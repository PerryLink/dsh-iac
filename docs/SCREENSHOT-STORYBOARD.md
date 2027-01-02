# dsh-iac 市场实拍分镜草案（1440×900）

> 遵循零占位图红线：本文件仅用于规划实拍素材，在真实 `1440×900` 脱敏 PNG 落盘前，不在 11 语 README 中嵌入 `<img>` 标签。

## 计划拍摄 3 图清单（目标目录：`C:\dshcap\dsh-iac\`）

1. **`01-plan-summary-and-risks.png`（主图：高危变更风险扫描）**
   - 场景：使用合成 `plan.json` 运行 `iac_plan_summary` 与 `iac_diff_risks`，高亮展示 RDS 替换告警、IAM 通配符策略及 `0.0.0.0/0` 端口暴露提示。
   - 脱敏检查：仅使用合成 AWS/云资源标识（如 `demo-vpc-001`），不含真实账号 ID 或公网 IP。
2. **`02-finops-cost-and-drift.png`（FinOps 成本增量与漂移检查）**
   - 场景：展示 `iac_estimate_cost` 输出的月度 USD 成本增量明细与 `iac_check_drift` 发现的线下漂移清单。
   - 脱敏检查：确保账单与实例标签均为合成测试数据。
3. **`03-rep-review-export.png`（REP v1 发布前评审单导出）**
   - 场景：展示 `iac_export_review` 生成的 Markdown + REP v1 评审报告及 `plan.json` SHA-256 锚点校验信息。
   - 脱敏检查：路径使用相对工作区路径，不暴露本机用户名。

## 本机采集与验收备忘

- 输出目录：`C:\dshcap\dsh-iac\`，分辨率固定 `1440×900` PNG。
- 实拍并人工核验无敏感信息后，再统一回填至仓库 `docs/assets/` 及 11 语 README。
