# dsh-iac — IaC Change Review & FinOps Guard

## Why It Matters

Reviewing thousands of lines of Terraform or OpenTofu `plan.json` by hand before a release makes it easy to miss destructive stateful resource replacements, wildcard IAM privilege escalations, public `0.0.0.0/0` port exposures, or unexpected monthly cloud cost spikes. `dsh-iac` operates strictly read-only against local `plan.json` files to surface risks, estimate FinOps cost deltas, inspect drift, and export SHA-256-anchored REP v1 review reports.

## Key Capabilities

- **Plan Change Summary (`iac_plan_summary`)**: Summarizes `create`, `update`, `replace`, and `destroy` counts along with the source `plan.json` SHA-256 digest.
- **High-Risk Security & Destructive Diff Scanner (`iac_diff_risks`)**: Flags destructive changes on stateful resources (RDS, S3, KMS, VPC/Subnet), wildcard IAM policies (`"Action": "*"` / `"Resource": "*"`), and public `0.0.0.0/0` exposure on sensitive ports (`22`, `3389`, `3306`, `5432`, `6379`, `27017`).
- **FinOps Monthly Cost Delta (`iac_estimate_cost`)**: Estimates monthly USD cost impact using built-in reference pricing.
- **Drift Inspection & REP v1 Export (`iac_check_drift`, `iac_export_review`)**: Extracts out-of-band `resource_drift` entries and writes a structured Markdown + REP v1 pre-release review report.

## Security Boundary

- **Strict Read-Only & Dual-Layer Execution Block**: Defaults to `readOnly: true` and `blockApplyExecution: true`, blocking `apply`, `destroy`, and `state rm` at both handler and `tools/pre-execute` layers without touching cloud credentials.
- **Bounded Output Budget**: Caps model-facing summaries at `maxSummaryBytes` (default `8192` bytes, G8).
- **Compatibility**: Built for Digital Staff Hub (DSH) `0.3.x / 0.4.x` and Node `^24.22.3 || >=26.13.1`.

## Quick Install

```bash
dsh plugin --profile <name> add dsh-iac
```

See [docs/configuration.md](configuration.md) for full configuration details.
