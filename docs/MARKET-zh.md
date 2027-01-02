# dsh-iac — 基础设施变更与 FinOps 审计守卫

## 为什么需要它

云基础设施变更上线前，人工翻看数千行 Terraform / OpenTofu `plan.json` 极易遗漏删库、重建有状态资源、IAM 通配符提权、公网 `0.0.0.0/0` 暴露敏感端口以及月度账单激增等隐患。`dsh-iac` 以严格只读方式解析本地 `plan.json`，在变更发布前完成风险扫描、FinOps 成本增量估算、线下漂移核查并输出带 SHA-256 锚点的 REP v1 评审报告。

## 核心能力

- **全量变更摘要（`iac_plan_summary`）**：统计 `create`、`update`、`replace`、`destroy` 资源数量并计算源文件 SHA-256 摘要。
- **高危安全与破坏性变更扫描（`iac_diff_risks`）**：识别 RDS/S3/KMS/VPC 等有状态资源的销毁与替换、IAM `"Action": "*"` / `"Resource": "*"` 提权策略，以及安全组向 `0.0.0.0/0` 暴露 22/3389/3306/5432/6379/27017 等敏感端口。
- **FinOps 月度成本变化估算（`iac_estimate_cost`）**：结合内置参考单价测算计划变更带来的月度费用增量（USD/月）。
- **线下漂移核查与 REP v1 评审导出（`iac_check_drift`、`iac_export_review`）**：解析 `resource_drift` 记录并导出可审计的 Markdown + REP v1 发布前变更评审单。

## 安全与边界

- **严格只读与双层执行拦截**：默认 `readOnly: true` 与 `blockApplyExecution: true`，在 Handler 与 `tools/pre-execute` 双层拦截 `apply`、`destroy`、`state rm` 等云端写操作，绝不直接触碰云账号或修改基础设施。
- **有界摘要输出**：工具返回受 `maxSummaryBytes`（默认 `8192` 字节）约束，避免超长计划文件撑爆会话上下文。
- **兼容范围**：适配 Digital Staff Hub (DSH) `0.3.x / 0.4.x` 与 Node `^24.22.3 || >=26.13.1`。

## 快速安装

```bash
dsh plugin --profile <name> add dsh-iac
```

更多配置细节见 [docs/configuration.md](configuration.md)。
