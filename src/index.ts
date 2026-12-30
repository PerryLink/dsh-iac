import type { IacGuardConfig } from './contracts.js'
import { IacGuardEngine } from './core.js'
import { assertReadOnlyIacOperation, truncateSummaryJson } from './guards.js'
import { formatSetupHintText } from './internal/setup-hint.js'

const renderValue = (_args: unknown, value: unknown): Array<{ type: 'text'; text: string }> => [
  { type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value ?? null) },
]

export const name = 'dsh-iac'
export const inject = ['tools'] as const

const defaults = {
  readOnly: true,
  workspaceRoot: process.cwd(),
  maxSummaryBytes: 8192,
  blockApplyExecution: true,
} satisfies IacGuardConfig

export const Config = {
  ...defaults,
  '~standard': {
    version: 1,
    vendor: 'dsh-iac',
    validate(value: unknown) {
      if (value === undefined) return { value: {} }
      if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        return { issues: [{ message: 'dsh-iac config must be an object' }] }
      }
      return { value }
    },
  },
}

export interface CordisContextLike {
  fiber?: { isDisposed?: boolean; signal?: AbortSignal }
  provide?: (serviceName: string, value: unknown) => void
  effect?: (fn: () => (() => void) | void, label?: string) => void
  on?: (event: string, listener: (...args: any[]) => any) => () => void
  tools?: {
    register?: (def: {
      name: string
      description: string
      parameters: Record<string, unknown>
      isConcurrencySafe?: () => boolean
      output: {
        schema: Record<string, unknown>
        render: (args: unknown, value: unknown) => Array<{ type: 'text'; text: string }>
      }
      execute: (input: Record<string, unknown>) => Promise<unknown>
    }) => () => void
  }
}

export function apply(ctx: CordisContextLike, rawConfig: Partial<IacGuardConfig> = {}): void {
  const fiber = ctx.fiber
  if (fiber?.isDisposed || fiber?.signal?.aborted) return
  const config: IacGuardConfig = {
    readOnly: true,
    workspaceRoot: rawConfig.workspaceRoot ?? process.cwd(),
    maxSummaryBytes: Math.min(rawConfig.maxSummaryBytes ?? 8192, 8192),
    blockApplyExecution: true,
  }

  const engine = new IacGuardEngine(config)
  ctx.provide?.('perrylinkIacGuard', engine)

  const registerLifecycle = () => {
    const disposers: Array<() => void> = []

    const SUMMARY_OUTPUT_SCHEMA = {
      type: 'object',
      additionalProperties: false,
      properties: {
        ok: { type: 'boolean' },
        summary: { type: 'string' },
      },
    }
    const RISK_OUTPUT_SCHEMA = {
      type: 'object',
      additionalProperties: false,
      properties: {
        ok: { type: 'boolean' },
        count: { type: 'number' },
        summary: { type: 'string' },
      },
    }
    const EXPORT_OUTPUT_SCHEMA = {
      type: 'object',
      additionalProperties: false,
      properties: {
        ok: { type: 'boolean' },
        result: {
          type: 'object',
          additionalProperties: false,
          properties: {
            outputPath: { type: 'string' },
            planSha256: { type: 'string' },
            riskSummary: {
              type: 'object',
              additionalProperties: false,
              properties: {
                critical: { type: 'number' },
                high: { type: 'number' },
                medium: { type: 'number' },
              },
            },
            monthlyDeltaUsd: { type: 'number' },
            repEvidence: {
              type: 'object',
              additionalProperties: false,
              properties: {
                schema: { type: 'string' },
                artifactSha256: { type: 'string' },
                generatedAt: { type: 'string' },
                sourceType: { type: 'string' },
              },
            },
          },
        },
      },
    }

    const addTool = (
      toolName: string,
      description: string,
      inputSchema: Record<string, unknown>,
      outputSchema: Record<string, unknown>,
      readOnly: boolean,
      execute: (input: Record<string, unknown>) => Promise<unknown>,
    ) => {
      if (!ctx.tools?.register) return
      const dispose = ctx.tools.register({
        name: toolName,
        description,
        parameters: inputSchema,
        ...(readOnly ? { isConcurrencySafe: () => true } : {}),
        output: {
          schema: outputSchema,
          render: renderValue,
        },
        execute,
      })
      if (typeof dispose === 'function') disposers.push(dispose)
    }

    addTool(
      'iac_plan_summary',
      'Summarize Terraform/OpenTofu plan.json resource changes (strictly read-only).',
      { type: 'object', required: ['planPath'], properties: { planPath: { type: 'string' } } },
      SUMMARY_OUTPUT_SCHEMA,
      true,
      async (input) => {
        const { plan, sha256 } = engine.loadPlanFile(String(input.planPath ?? ''))
        return { ok: true, summary: truncateSummaryJson(engine.summarizePlan(plan, sha256), config.maxSummaryBytes) }
      },
    )

    addTool(
      'iac_diff_risks',
      'Detect high-risk destroy/replace stateful resources, IAM wildcards, and 0.0.0.0/0 exposure.',
      { type: 'object', required: ['planPath'], properties: { planPath: { type: 'string' } } },
      RISK_OUTPUT_SCHEMA,
      true,
      async (input) => {
        const { plan } = engine.loadPlanFile(String(input.planPath ?? ''))
        const findings = engine.analyzeRisks(plan)
        return { ok: true, count: findings.length, summary: truncateSummaryJson(findings, config.maxSummaryBytes) }
      },
    )

    addTool(
      'iac_estimate_cost',
      'Estimate monthly FinOps cost delta from Terraform/OpenTofu plan.json.',
      { type: 'object', required: ['planPath'], properties: { planPath: { type: 'string' } } },
      SUMMARY_OUTPUT_SCHEMA,
      true,
      async (input) => {
        const { plan } = engine.loadPlanFile(String(input.planPath ?? ''))
        return { ok: true, summary: truncateSummaryJson(engine.estimateCost(plan), config.maxSummaryBytes) }
      },
    )

    addTool(
      'iac_check_drift',
      'Inspect resource_drift entries in Terraform/OpenTofu plan.json.',
      { type: 'object', required: ['planPath'], properties: { planPath: { type: 'string' } } },
      SUMMARY_OUTPUT_SCHEMA,
      true,
      async (input) => {
        const { plan } = engine.loadPlanFile(String(input.planPath ?? ''))
        return { ok: true, summary: truncateSummaryJson(engine.checkDrift(plan), config.maxSummaryBytes) }
      },
    )

    addTool(
      'iac_export_review',
      'Export Markdown + REP v1 pre-release IaC review report within workspaceRoot.',
      {
        type: 'object',
        required: ['planPath', 'outputPath'],
        properties: { planPath: { type: 'string' }, outputPath: { type: 'string' } },
      },
      EXPORT_OUTPUT_SCHEMA,
      false,
      async (input) => {
        const result = engine.exportReview(String(input.planPath ?? ''), String(input.outputPath ?? ''))
        return { ok: true, result }
      },
    )

    if (ctx.on) {
      const disposeHook = ctx.on('tools/pre-execute', (event: { name?: string; toolName?: string; arguments?: { command?: string }; args?: { command?: string } }, next?: () => unknown) => {
        if (fiber?.isDisposed || fiber?.signal?.aborted) return typeof next === 'function' ? next() : undefined
        const command = event?.arguments?.command ?? event?.args?.command
        const toolName = event?.name ?? event?.toolName
        if (command) {
          assertReadOnlyIacOperation(String(command))
        }
        if (toolName && /iac_(apply|destroy)/i.test(toolName)) {
          throw new Error(
            formatSetupHintText({
              code: 'E_IAC_READONLY_BLOCKED',
              summary: `G5 read-only violation: "${toolName}" is not permitted.`,
              nextAction: 'dsh-iac 严格只读，仅用于分析 Terraform/OpenTofu plan.json；请在 CI/CD 流水线或人工终端中执行 apply/destroy',
            }),
          )
        }
        return typeof next === 'function' ? next() : undefined
      })
      if (typeof disposeHook === 'function') disposers.push(disposeHook)
    }

    return () => {
      for (const dispose of disposers) dispose()
    }
  }

  if (ctx.effect) ctx.effect(registerLifecycle, 'dsh-iac: lifecycle')
  else registerLifecycle()

}

export * from './contracts.js'
export * from './guards.js'
export * from './core.js'
