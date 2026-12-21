export type TerraformAction = 'no-op' | 'create' | 'read' | 'update' | 'delete'

export interface TerraformResourceChange {
  address: string
  type: string
  name: string
  provider_name?: string
  change: {
    actions: TerraformAction[]
    before?: Record<string, unknown> | null
    after?: Record<string, unknown> | null
    before_sensitive?: unknown
    after_sensitive?: unknown
  }
}

export interface TerraformPlanJson {
  format_version?: string
  terraform_version?: string
  resource_changes?: TerraformResourceChange[]
  resource_drift?: TerraformResourceChange[]
}

export interface PlanSummary {
  formatVersion: string
  terraformVersion: string
  planSha256: string
  counts: {
    create: number
    update: number
    replace: number
    delete: number
    noOp: number
    total: number
  }
  byResourceType: Record<string, number>
}

export type RiskSeverity = 'critical' | 'high' | 'medium'

export interface RiskFinding {
  ruleId: string
  severity: RiskSeverity
  address: string
  resourceType: string
  action: string
  message: string
}

export interface CostDeltaItem {
  address: string
  resourceType: string
  action: string
  beforeMonthlyUsd: number
  afterMonthlyUsd: number
  deltaMonthlyUsd: number
  pricingNote: string
}

export interface CostEstimateResult {
  currency: 'USD'
  monthlyDeltaUsd: number
  beforeMonthlyUsd: number
  afterMonthlyUsd: number
  items: CostDeltaItem[]
  assumptions: string
}

export interface DriftItem {
  address: string
  resourceType: string
  actions: string[]
  changedAttributes: string[]
}

export interface DriftReport {
  hasDrift: boolean
  driftCount: number
  items: DriftItem[]
}

export interface ReviewExportResult {
  outputPath: string
  planSha256: string
  riskSummary: { critical: number; high: number; medium: number }
  monthlyDeltaUsd: number
  repEvidence: {
    schema: 'rep/v1'
    artifactSha256: string
    generatedAt: string
    sourceType: 'terraform-plan-json'
  }
}

export interface IacGuardConfig {
  readOnly: boolean
  workspaceRoot: string
  maxSummaryBytes: number
  blockApplyExecution: boolean
}
