# dsh-iac

PerryLink DSH 基础设施即代码（Terraform / OpenTofu）只读变更风险评审与 FinOps 成本守卫插件（`row.id: perrylink-iac-guard`）。

## 能力边界与核心特性

- **严格只读分析（永不执行 `apply` / `destroy`）**：仅解析 `terraform show -json` / `tofu show -json` 生成的 `plan.json`，不触碰云厂商凭证，不执行任何基础设施写操作。
- **高危变更红线扫描**：自动识别有状态资源（RDS、S3、KMS、VPC/Subnet）的 `destroy`/`replace`、IAM 通配符策略（`"Action": "*"` / `"Resource": "*"`）以及安全组对 `0.0.0.0/0` 或 `::/0` 暴露 22/3389/3306/5432/6379/27017 等敏感端口。
- **FinOps 月度成本估算与漂移检查**：基于内置参考单价估算月度成本增量，解析 `resource_drift` 线下漂移，并导出附带 `plan.json` SHA-256 锚点的 Markdown + REP v1 评审报告。

## 安全模型（G1–G8）

- **G5 三层防绕过**：仅注册 5 个只读分析/导出工具，Handler 与 `tools/pre-execute` 钩子双重拦截 `apply`、`destroy`、`state rm` 等变命令。
- **G6 零明文凭证**：内置敏感字段脱敏器，屏蔽 `password`/`secret`/`token`/`private_key` 等键名。
- **G7 Windows 一等公民**：读写路径强制 `realpath` 防目录穿越校验，零 `.pathname` 误用。
- **G8 上下文预算**：共注册 5 个工具，工具摘要输出严格限制在 `<= 8 KB`。

## 工具清单

| 工具名 | 权限 | 说明 |
| :--- | :---: | :--- |
| `iac_plan_summary` | 只读 | 汇总 `plan.json` 新增/更新/替换/销毁统计与 SHA-256 摘要 |
| `iac_diff_risks` | 只读 | 扫描删库/改网、IAM 通配符与公网敏感端口暴露风险 |
| `iac_estimate_cost` | 只读 | 估算变更带来的月度 FinOps 成本增量（USD/月） |
| `iac_check_drift` | 只读 | 检测 `resource_drift` 线下人工漂移项 |
| `iac_export_review` | 工作区导出 | 生成 Markdown + REP v1 发布前变更评审报告 |

## 快速开始

```bash
pnpm run check
```
