import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type {
  CostDeltaItem,
  CostEstimateResult,
  DriftItem,
  DriftReport,
  IacGuardConfig,
  PlanSummary,
  ReviewExportResult,
  RiskFinding,
  TerraformAction,
  TerraformPlanJson,
  TerraformResourceChange,
} from './contracts.js'
import { assertSafeReadPath, assertSafeWritePath } from './guards.js'

const STATEFUL_OR_NET_TYPES = [
  'aws_db_instance',
  'aws_rds_cluster',
  'aws_s3_bucket',
  'aws_kms_key',
  'aws_vpc',
  'aws_subnet',
  'azurerm_mssql_database',
  'google_sql_database_instance',
  'alicloud_db_instance',
]

const SENSITIVE_PORTS = new Set([22, 3389, 3306, 5432, 6379, 27017, 9200])

const INSTANCE_MONTHLY_USD: Record<string, number> = {
  't3.micro': 7.59,
  't3.small': 15.18,
  't3.medium': 30.37,
  't3.large': 60.74,
  'm5.large': 70.08,
  'm5.xlarge': 140.16,
  'db.t3.micro': 12.41,
  'db.t3.medium': 49.64,
  'db.r6g.large': 182.5,
  'db.r6g.xlarge': 365.0,
}

const DEFAULT_TYPE_MONTHLY_USD: Record<string, number> = {
  aws_nat_gateway: 32.85,
  aws_lb: 16.43,
  aws_eks_cluster: 73.0,
  aws_s3_bucket: 2.3,
  aws_db_instance: 49.64,
  aws_instance: 30.37,
}

export function classifyAction(actions: TerraformAction[]): 'create' | 'update' | 'replace' | 'delete' | 'no-op' {
  const hasCreate = actions.includes('create')
  const hasDelete = actions.includes('delete')
  if (hasCreate && hasDelete) return 'replace'
  if (hasDelete) return 'delete'
  if (hasCreate) return 'create'
  if (actions.includes('update')) return 'update'
  return 'no-op'
}

function estimateSingleResourceMonthly(type: string, state: Record<string, unknown> | null | undefined): { usd: number; note: string } {
  if (!state) return { usd: 0, note: 'not provisioned' }
  const instanceType = String(state.instance_type ?? state.instance_class ?? '').trim()
  if (instanceType && INSTANCE_MONTHLY_USD[instanceType] !== undefined) {
    return { usd: INSTANCE_MONTHLY_USD[instanceType], note: `reference rate for ${instanceType} (730h/mo)` }
  }
  if (DEFAULT_TYPE_MONTHLY_USD[type] !== undefined) {
    return { usd: DEFAULT_TYPE_MONTHLY_USD[type], note: `baseline monthly rate for ${type}` }
  }
  return { usd: 0, note: 'no built-in rate (estimated $0)' }
}

function inspectIamWildcards(after: Record<string, unknown> | null | undefined): boolean {
  if (!after) return false
  const policyText = typeof after.policy === 'string' ? after.policy : JSON.stringify(after)
  return /"Action"\s*:\s*"\*"/.test(policyText) || /"Resource"\s*:\s*"\*"/.test(policyText)
}

function inspectPublicSensitiveIngress(after: Record<string, unknown> | null | undefined): number[] {
  if (!after) return []
  const exposed: number[] = []
  const ingress = Array.isArray(after.ingress) ? after.ingress : [after]
  for (const rule of ingress) {
    if (!rule || typeof rule !== 'object') continue
    const r = rule as Record<string, unknown>
    const cidrs = [
      ...(Array.isArray(r.cidr_blocks) ? r.cidr_blocks : []),
      ...(Array.isArray(r.ipv6_cidr_blocks) ? r.ipv6_cidr_blocks : []),
    ].map(String)
    const isPublic = cidrs.includes('0.0.0.0/0') || cidrs.includes('::/0')
    if (!isPublic) continue
    const fromPort = Number(r.from_port ?? -1)
    const toPort = Number(r.to_port ?? -1)
    for (const port of SENSITIVE_PORTS) {
      if (fromPort === 0 && toPort === 0) exposed.push(port)
      else if (fromPort <= port && port <= toPort) exposed.push(port)
    }
  }
  return Array.from(new Set(exposed)).sort((a, b) => a - b)
}

export class IacGuardEngine {
  private readonly config: IacGuardConfig

  constructor(config: IacGuardConfig) {
    this.config = config
  }

  loadPlanFile(planPath: string): { plan: TerraformPlanJson; sha256: string; resolvedPath: string } {
    const resolvedPath = assertSafeReadPath(planPath, this.config.workspaceRoot)
    const raw = readFileSync(resolvedPath, 'utf8')
    const sha256 = createHash('sha256').update(raw, 'utf8').digest('hex')
    const plan = JSON.parse(raw) as TerraformPlanJson
    return { plan, sha256, resolvedPath }
  }

  summarizePlan(plan: TerraformPlanJson, sha256: string): PlanSummary {
    const changes = Array.isArray(plan.resource_changes) ? plan.resource_changes : []
    const counts = { create: 0, update: 0, replace: 0, delete: 0, noOp: 0, total: changes.length }
    const byResourceType: Record<string, number> = {}

    for (const rc of changes) {
      const kind = classifyAction(rc.change?.actions ?? ['no-op'])
      if (kind === 'no-op') counts.noOp += 1
      else counts[kind] += 1
      byResourceType[rc.type] = (byResourceType[rc.type] ?? 0) + 1
    }

    return {
      formatVersion: plan.format_version ?? 'unknown',
      terraformVersion: plan.terraform_version ?? 'unknown',
      planSha256: sha256,
      counts,
      byResourceType,
    }
  }

  analyzeRisks(plan: TerraformPlanJson): RiskFinding[] {
    const changes = Array.isArray(plan.resource_changes) ? plan.resource_changes : []
    const findings: RiskFinding[] = []

    for (const rc of changes) {
      const action = classifyAction(rc.change?.actions ?? ['no-op'])
      const isStatefulOrNet = STATEFUL_OR_NET_TYPES.some((t) => rc.type.includes(t))

      if ((action === 'delete' || action === 'replace') && isStatefulOrNet) {
        findings.push({
          ruleId: 'IAC-001',
          severity: 'critical',
          address: rc.address,
          resourceType: rc.type,
          action,
          message: `Stateful or core network resource "${rc.address}" is scheduled for ${action}.`,
        })
      } else if (action === 'delete' || action === 'replace') {
        findings.push({
          ruleId: 'IAC-002',
          severity: 'medium',
          address: rc.address,
          resourceType: rc.type,
          action,
          message: `Resource "${rc.address}" will undergo destructive ${action}.`,
        })
      }

      if (rc.type.includes('iam') && (action === 'create' || action === 'update' || action === 'replace')) {
        if (inspectIamWildcards(rc.change?.after)) {
          findings.push({
            ruleId: 'IAC-003',
            severity: 'high',
            address: rc.address,
            resourceType: rc.type,
            action,
            message: `IAM policy on "${rc.address}" contains wildcard Action/Resource "*".`,
          })
        }
      }

      if (rc.type.includes('security_group') && (action === 'create' || action === 'update' || action === 'replace')) {
        const ports = inspectPublicSensitiveIngress(rc.change?.after)
        if (ports.length > 0) {
          findings.push({
            ruleId: 'IAC-004',
            severity: 'critical',
            address: rc.address,
            resourceType: rc.type,
            action,
            message: `Security group "${rc.address}" exposes sensitive port(s) [${ports.join(', ')}] to 0.0.0.0/0 or ::/0.`,
          })
        }
      }
    }

    return findings
  }

  estimateCost(plan: TerraformPlanJson): CostEstimateResult {
    const changes = Array.isArray(plan.resource_changes) ? plan.resource_changes : []
    const items: CostDeltaItem[] = []
    let beforeMonthlyUsd = 0
    let afterMonthlyUsd = 0

    for (const rc of changes) {
      const action = classifyAction(rc.change?.actions ?? ['no-op'])
      if (action === 'no-op') continue
      const beforeEst = estimateSingleResourceMonthly(rc.type, rc.change?.before)
      const afterEst = estimateSingleResourceMonthly(rc.type, rc.change?.after)
      const delta = Number((afterEst.usd - beforeEst.usd).toFixed(2))
      beforeMonthlyUsd += beforeEst.usd
      afterMonthlyUsd += afterEst.usd
      items.push({
        address: rc.address,
        resourceType: rc.type,
        action,
        beforeMonthlyUsd: Number(beforeEst.usd.toFixed(2)),
        afterMonthlyUsd: Number(afterEst.usd.toFixed(2)),
        deltaMonthlyUsd: delta,
        pricingNote: afterEst.usd > 0 ? afterEst.note : beforeEst.note,
      })
    }

    return {
      currency: 'USD',
      beforeMonthlyUsd: Number(beforeMonthlyUsd.toFixed(2)),
      afterMonthlyUsd: Number(afterMonthlyUsd.toFixed(2)),
      monthlyDeltaUsd: Number((afterMonthlyUsd - beforeMonthlyUsd).toFixed(2)),
      items,
      assumptions: 'On-demand US-East reference rates assuming 730 hours/month; actual enterprise discounts/egress not included.',
    }
  }

  checkDrift(plan: TerraformPlanJson): DriftReport {
    const driftList: TerraformResourceChange[] = Array.isArray(plan.resource_drift) ? plan.resource_drift : []
    const items: DriftItem[] = driftList.map((entry) => {
      const before = entry.change?.before ?? {}
      const after = entry.change?.after ?? {}
      const keys = new Set([...Object.keys(before), ...Object.keys(after)])
      const changedAttributes = Array.from(keys).filter(
        (k) => JSON.stringify((before as Record<string, unknown>)[k]) !== JSON.stringify((after as Record<string, unknown>)[k]),
      )
      return {
        address: entry.address,
        resourceType: entry.type,
        actions: entry.change?.actions ?? [],
        changedAttributes,
      }
    })
    return { hasDrift: items.length > 0, driftCount: items.length, items }
  }

  exportReview(planPath: string, outputPath: string): ReviewExportResult {
    const { plan, sha256 } = this.loadPlanFile(planPath)
    const summary = this.summarizePlan(plan, sha256)
    const risks = this.analyzeRisks(plan)
    const cost = this.estimateCost(plan)
    const drift = this.checkDrift(plan)

    const safeOut = assertSafeWritePath(outputPath, this.config.workspaceRoot)
    mkdirSync(path.dirname(safeOut), { recursive: true })

    const riskSummary = {
      critical: risks.filter((r) => r.severity === 'critical').length,
      high: risks.filter((r) => r.severity === 'high').length,
      medium: risks.filter((r) => r.severity === 'medium').length,
    }
    const generatedAt = new Date().toISOString()

    const md = [
      '# IaC Pre-Release Change Review (REP v1)',
      '',
      `- **Plan SHA-256**: \`${sha256}\``,
      `- **Terraform / OpenTofu Version**: \`${summary.terraformVersion}\``,
      `- **Generated At**: \`${generatedAt}\``,
      `- **Changes**: +${summary.counts.create} create / ~${summary.counts.update} update / ±${summary.counts.replace} replace / -${summary.counts.delete} delete`,
      `- **Estimated Monthly Cost Delta**: \`$${cost.monthlyDeltaUsd.toFixed(2)} USD/month\``,
      `- **Out-of-Band Drift**: \`${drift.driftCount} resource(s)\``,
      '',
      '## Risk Findings',
      risks.length === 0
        ? '- No critical, high, or medium risk findings detected.'
        : risks.map((r) => `- **[${r.severity.toUpperCase()} / ${r.ruleId}]** \`${r.address}\` (${r.action}): ${r.message}`).join('\n'),
      '',
      '## FinOps Assumptions',
      `- ${cost.assumptions}`,
      '',
    ].join('\n')

    writeFileSync(safeOut, md, 'utf8')
    return {
      outputPath: safeOut,
      planSha256: sha256,
      riskSummary,
      monthlyDeltaUsd: cost.monthlyDeltaUsd,
      repEvidence: {
        schema: 'rep/v1',
        artifactSha256: sha256,
        generatedAt,
        sourceType: 'terraform-plan-json',
      },
    }
  }
}
