# dsh-iac

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · Strictly read-only Terraform / OpenTofu risk & FinOps guard
<!-- automd:compat -->

## Overview

`dsh-iac` is a strictly read-only DeepSeek Harness plugin for reviewing Terraform and OpenTofu change plans. It parses `plan.json` files produced by `terraform show -json` or `tofu show -json`, flags high-risk infrastructure changes, estimates monthly FinOps cost deltas, detects `resource_drift`, and exports Markdown + REP v1 pre-release reviews anchored to the `plan.json` SHA-256 digest.

> **Read-Only & Non-Execution Notice**: This plugin never runs `terraform apply`, `destroy`, or `state rm` and never accesses cloud provider credentials. Built-in FinOps cost estimates rely on reference unit rates for change-review alerts and do not replace cloud billing forecasts.

## Quick Start

1. Install the plugin:

```bash
dsh plugin --profile <profile> add dsh-iac
```

2. Mount `cordis.patch.yml` in your profile:

```yaml
plugins:
  - id: perrylink-iac-guard
    name: dsh-iac
    config:
      readOnly: true
      maxSummaryBytes: 8192
      blockApplyExecution: true
```

3. Generate `plan.json` in your workspace first:

```bash
terraform plan -out=tfplan && terraform show -json tfplan > plan.json
# Or with OpenTofu: tofu plan -out=tfplan && tofu show -json tfplan > plan.json
```

4. Run a read-only first prompt in chat (for example: *"Use `iac_plan_summary` and `iac_diff_risks` to review `./plan.json` and estimate the monthly cost delta"*), then export a pre-release review via `iac_export_review`.

## Core Capabilities

- **High-risk change scanning (`iac_diff_risks`)**: Detects `destroy`/`replace` on stateful resources (RDS, S3, KMS, VPC/Subnet), IAM wildcard policies (`"Action": "*"` / `"Resource": "*"`), and security groups exposing sensitive ports (22, 3389, 3306, 5432, 6379, 27017) to `0.0.0.0/0` or `::/0`.
- **FinOps monthly cost delta (`iac_estimate_cost`)**: Estimates monthly cost impact (USD/month) from planned resource additions, updates, and deletions.
- **Drift inspection (`iac_check_drift`)**: Surfaces out-of-band console modifications captured in `resource_drift`.
- **REP v1 review export (`iac_export_review`)**: Writes a Markdown + REP v1 pre-release review report anchored to the SHA-256 hash of `plan.json`.

## How It Works

1. Reads `plan.json` through `realpath` traversal validation and computes its SHA-256 hash.
2. Scrubs sensitive keys (`password`, `secret`, `token`, `private_key`) before evaluating risk rules, cost deltas, and drift entries.
3. Returns summaries bounded by `maxSummaryBytes` or exports a structured Markdown + REP v1 report via `iac_export_review`.

## Commands, Tools & UI

This plugin registers 5 tools and provides no standalone web UI or CLI subcommands:

| Tool | Access | Purpose |
| :--- | :--- | :--- |
| `iac_plan_summary` | Read-only | Summarize create/update/replace/destroy counts and `plan.json` SHA-256 |
| `iac_diff_risks` | Read-only | Flag stateful destruction, IAM wildcards, and public sensitive port exposure |
| `iac_estimate_cost` | Read-only | Estimate monthly FinOps cost delta (USD/month) |
| `iac_check_drift` | Read-only | Inspect `resource_drift` out-of-band changes |
| `iac_export_review` | Workspace export | Export a Markdown + REP v1 pre-release review report |

## Configuration

Key options: `readOnly` (default `true`), `maxSummaryBytes` (default `8192`), and `blockApplyExecution` (default `true`).

See [Configuration & Tool Reference](docs/configuration.md) for full details.

## Security Boundaries, Permissions & Known Limitations

- **Declared permissions**: `fs:workspace-readonly`, `fs:review-export`.
- **G5 anti-bypass**: Both handlers and `tools/pre-execute` hooks block `apply`, `destroy`, and `state rm`.
- **G6 zero plaintext secrets**: Built-in sanitizer masks `password`, `secret`, `token`, and `private_key` fields; no cloud credentials are read.

## Compatibility

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25 || >=26.13.1`
- **Package manager**: `pnpm@11.28.5`

## Extensions & Advanced Usage

- **PR review integration**: Pair with `dsh-forge-git` or `dsh-github-bot` to post `iac_export_review` summaries on infrastructure pull requests.
- **Pair with supply-chain checks**: Combine with `dsh-sbom` to audit both infrastructure diffs and software dependencies before release.

## FAQ

**Does `dsh-iac` require AWS or cloud access keys?**
No. It analyzes local `plan.json` files strictly offline and never contacts cloud APIs or reads provider credentials.

**Why might `iac_estimate_cost` differ from actual cloud invoices?**
Estimates use built-in reference unit prices for quick change-review alerts and omit custom enterprise discounts, variable egress, or reserved-instance commitments.

## Ecosystem & Interoperability

`dsh-iac` is part of the [PerryLink](https://github.com/PerryLink) DeepSeek Harness plugin family alongside `dsh-sbom`, `dsh-ops-pilot`, and `dsh-policylens`.

## Development & License

Run the full local verification suite (typecheck, tests, and G1–G8 static gate):

```bash
pnpm run check
```

Licensed under [Apache-2.0](LICENSE).

<!-- automd:footer -->
