# dsh-iac 配置与工具参考

本文件收录 `dsh-iac`（Cordis Row ID：`perrylink-iac-guard`）的完整配置项、安全边界与 5 个工具说明。

## 插件配置（`cordis.patch.yml`）

```yaml
plugins:
  - id: perrylink-iac-guard
    name: dsh-iac
    config:
      readOnly: true
      maxSummaryBytes: 8192
      blockApplyExecution: true
```

| 键名 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `readOnly` | `boolean` | `true` | 强制只读分析模式，不执行任何云端基础设施写操作。 |
| `maxSummaryBytes` | `number` | `8192` | 单次工具返回摘要的最大字节数上限（G8）。 |
| `blockApplyExecution` | `boolean` | `true` | 在 Handler 与 `tools/pre-execute` 双层拦截 `apply`、`destroy`、`state rm` 等高危变更命令。 |

## 工具清单（5 个）

| 工具名 | 访问权限 | 说明 |
| :--- | :--- | :--- |
| `iac_plan_summary` | 只读 | 解析 `terraform show -json` / `tofu show -json` 生成的 `plan.json`，汇总新增/更新/替换/销毁统计与 SHA-256 摘要。 |
| `iac_diff_risks` | 只读 | 扫描有状态资源（RDS、S3、KMS、VPC/Subnet）的 `destroy`/`replace`、IAM 通配符策略（`"Action": "*"` / `"Resource": "*"`）及安全组公网暴露 22/3389/3306/5432/6379/27017 等敏感端口。 |
| `iac_estimate_cost` | 只读 | 基于内置参考单价估算变更带来的月度 FinOps 成本增量（USD/月）。 |
| `iac_check_drift` | 只读 | 解析 `resource_drift` 线下人工漂移项。 |
| `iac_export_review` | 工作区导出 | 生成附带 `plan.json` SHA-256 锚点的 Markdown + REP v1 发布前变更评审报告。 |
