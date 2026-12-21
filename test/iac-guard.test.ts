import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { IacGuardEngine, apply, assertReadOnlyIacOperation, redactSensitiveObject } from '../src/index.ts'

const SAMPLE_PLAN = {
  format_version: '1.2',
  terraform_version: '1.9.5',
  resource_changes: [
    {
      address: 'aws_db_instance.primary',
      type: 'aws_db_instance',
      name: 'primary',
      change: {
        actions: ['delete', 'create'],
        before: { instance_class: 'db.t3.medium' },
        after: { instance_class: 'db.r6g.large' },
      },
    },
    {
      address: 'aws_security_group.web',
      type: 'aws_security_group',
      name: 'web',
      change: {
        actions: ['update'],
        before: {},
        after: { ingress: [{ from_port: 22, to_port: 22, cidr_blocks: ['0.0.0.0/0'] }] },
      },
    },
    {
      address: 'aws_iam_policy.admin',
      type: 'aws_iam_policy',
      name: 'admin',
      change: {
        actions: ['create'],
        before: null,
        after: { policy: '{"Statement":[{"Effect":"Allow","Action":"*","Resource":"*"}]}' },
      },
    },
  ],
  resource_drift: [
    {
      address: 'aws_security_group.web',
      type: 'aws_security_group',
      name: 'web',
      change: {
        actions: ['update'],
        before: { description: 'old' },
        after: { description: 'manual-hotfix' },
      },
    },
  ],
}

test('analyzes plan summary, critical risks, FinOps cost delta, drift, and exports REP v1 review', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'dsh-iac-'))
  try {
    const planFile = path.join(tmp, 'plan.json')
    writeFileSync(planFile, JSON.stringify(SAMPLE_PLAN), 'utf8')

    const engine = new IacGuardEngine({
      readOnly: true,
      workspaceRoot: tmp,
      maxSummaryBytes: 8192,
      blockApplyExecution: true,
    })

    const { plan, sha256 } = engine.loadPlanFile('plan.json')
    const summary = engine.summarizePlan(plan, sha256)
    assert.equal(summary.counts.replace, 1)
    assert.equal(summary.counts.create, 1)
    assert.equal(summary.counts.update, 1)

    const risks = engine.analyzeRisks(plan)
    assert.ok(risks.some((r) => r.ruleId === 'IAC-001' && r.severity === 'critical'))
    assert.ok(risks.some((r) => r.ruleId === 'IAC-003' && r.severity === 'high'))
    assert.ok(risks.some((r) => r.ruleId === 'IAC-004' && r.severity === 'critical'))

    const cost = engine.estimateCost(plan)
    assert.ok(cost.monthlyDeltaUsd > 100)

    const drift = engine.checkDrift(plan)
    assert.equal(drift.hasDrift, true)
    assert.equal(drift.driftCount, 1)

    const exported = engine.exportReview('plan.json', 'reviews/change-review.md')
    assert.equal(exported.repEvidence.schema, 'rep/v1')
    assert.ok(readFileSync(exported.outputPath, 'utf8').includes(sha256))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('blocks mutating terraform apply/destroy, path traversal, and redacts secret fields', () => {
  assert.throws(() => assertReadOnlyIacOperation('terraform apply -auto-approve'), /G5 read-only/)
  assert.throws(() => assertReadOnlyIacOperation('tofu destroy'), /G5 read-only/)

  const redacted = redactSensitiveObject({ db_password: 's3cr3t', host: 'db.local' }) as Record<string, unknown>
  assert.equal(redacted.db_password, '[REDACTED]')
  assert.equal(redacted.host, 'db.local')

  const tmp = mkdtempSync(path.join(os.tmpdir(), 'dsh-iac-'))
  try {
    const engine = new IacGuardEngine({
      readOnly: true,
      workspaceRoot: tmp,
      maxSummaryBytes: 8192,
      blockApplyExecution: true,
    })
    assert.throws(() => engine.loadPlanFile('../outside.json'))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('registers exactly 5 read-only tools and hooks pre-execute', () => {
  const registered: string[] = []
  let preExecute: ((ev: any) => void) | undefined
  apply({
    tools: {
      register(def) {
        registered.push(def.name)
        return () => {}
      },
    },
    on(ev, fn) {
      if (ev === 'tools/pre-execute') preExecute = fn
      return () => {}
    },
  })

  assert.deepEqual(registered, [
    'iac_plan_summary',
    'iac_diff_risks',
    'iac_estimate_cost',
    'iac_check_drift',
    'iac_export_review',
  ])
  assert.ok(preExecute)
  assert.throws(() => preExecute!({ toolName: 'iac_apply', args: { command: 'terraform apply' } }), /G5/)
})
