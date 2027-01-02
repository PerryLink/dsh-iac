<div align="center">

# dsh-iac

**Strictly read-only Terraform / OpenTofu `plan.json` risk analyzer, FinOps monthly cost delta estimator, drift detector, and REP v1 review exporter for DSH**

> Built for Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-iac-guard`

[简体中文](README.md) · **English** · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## Highlights

- **Plan Change Summary & SHA-256 Anchor**: Parses `plan.json` from `terraform show -json` / `tofu show -json` to summarize `create`, `update`, `replace`, and `destroy` counts with a source SHA-256 digest.
- **High-Risk & Public Exposure Detection**: Flags destructive `destroy`/`replace` on stateful resources (RDS, S3, KMS, VPC/Subnet), wildcard IAM policies (`"Action": "*"` / `"Resource": "*"`), and `0.0.0.0/0` exposure on sensitive ports (`22`, `3389`, `3306`, `5432`, `6379`, `27017`).
- **FinOps Cost Delta & Drift Inspection**: Estimates monthly USD cost impact using built-in reference pricing and extracts out-of-band `resource_drift` entries.
- **Strict Read-Only & Dual-Layer Execution Block**: Defaults to `readOnly: true` and `blockApplyExecution: true`, blocking `apply`, `destroy`, and `state rm` across both handler and `tools/pre-execute` layers.

## Quick Start

Install the plugin into your DSH profile:

```bash
dsh plugin --profile <name> add dsh-iac
```

Point the tools to a local `plan.json` file to run `iac_plan_summary`, `iac_diff_risks`, and `iac_estimate_cost` before release.

## Built-in Tools

| Tool | Access | Purpose |
| --- | --- | --- |
| `iac_plan_summary` | Read-only | Parse `plan.json` and summarize create, update, replace, and destroy counts with SHA-256 digest. |
| `iac_diff_risks` | Read-only | Detect stateful resource destroy/replace, IAM wildcard escalation, and `0.0.0.0/0` port exposure. |
| `iac_estimate_cost` | Read-only | Estimate monthly FinOps USD cost delta for planned infrastructure changes. |
| `iac_check_drift` | Read-only | Inspect out-of-band `resource_drift` entries recorded in `plan.json`. |
| `iac_export_review` | Workspace export | Export a structured Markdown + REP v1 pre-release review report anchored to `plan.json` SHA-256. |

## Configuration

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `readOnly` | `boolean` | `true` | Enforce strict read-only analysis without executing cloud infrastructure writes. |
| `maxSummaryBytes` | `number` | `8192` | Maximum byte budget for tool summaries returned to the model (G8). |
| `blockApplyExecution` | `boolean` | `true` | Block `apply`, `destroy`, and `state rm` at both handler and `tools/pre-execute` layers. |

See [docs/configuration.md](docs/configuration.md) for full details.

## Ecosystem & Security Boundary

- **Local Read-Only, Zero Cloud Write Access**: Reads only workspace `plan.json` files without requiring cloud write credentials or mutating live infrastructure.
- **REP v1 Auditable Evidence**: `iac_export_review` emits hash-anchored review artifacts ready for pre-release sign-off workflows.

## Development & License

```bash
pnpm run check
```

Runs typecheck, build, unit tests, `G1–G8` gates, and 11-language README sync checks. See [docs/MARKET-en.md](docs/MARKET-en.md) and [LICENSE](LICENSE).
