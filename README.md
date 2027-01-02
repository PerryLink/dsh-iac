<div align="center">

# dsh-iac

**面向 DSH 的严格只读 Terraform / OpenTofu `plan.json` 风险审计、FinOps 月度成本估算、漂移检测与 REP v1 评审导出守卫**

> 适配 Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-iac-guard`

**简体中文** · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## 核心特性

- **变更全量摘要与 SHA-256 锚点**：解析 `terraform show -json` / `tofu show -json` 生成的 `plan.json`，汇总 `create`、`update`、`replace`、`destroy` 资源数量并生成源文件校验摘要。
- **高危风险与公网暴露扫描**：识别 RDS、S3、KMS、VPC/Subnet 等有状态资源销毁/替换、IAM 通配符策略（`"Action": "*"` / `"Resource": "*"`）及安全组向 `0.0.0.0/0` 暴露 22/3389/3306/5432/6379/27017 等敏感端口。
- **FinOps 月度成本与漂移审计**：按内置参考单价估算计划变更的月度费用增量（USD/月），并解析 `resource_drift` 线下人工漂移项。
- **严格只读与双层执行阻断**：默认 `readOnly: true` 与 `blockApplyExecution: true`，在 Handler 与 `tools/pre-execute` 双层拦截 `apply`、`destroy`、`state rm` 等破坏性变更。

## 快速开始

将插件安装到你的 DSH Profile：

```bash
dsh plugin --profile <name> add dsh-iac
```

安装后直接指定本地 `plan.json` 路径，即可调用 `iac_plan_summary`、`iac_diff_risks` 与 `iac_estimate_cost` 完成发布前评审。

## 内置工具

| 工具 | 访问权限 | 用途 |
| --- | --- | --- |
| `iac_plan_summary` | 只读 | 解析 `plan.json`，汇总新增、更新、替换与销毁资源统计及 SHA-256 摘要。 |
| `iac_diff_risks` | 只读 | 扫描有状态资源销毁/替换、IAM 通配符提权及 `0.0.0.0/0` 高危端口公网暴露。 |
| `iac_estimate_cost` | 只读 | 基于资源规格变化估算月度 FinOps 成本增量（USD/月）。 |
| `iac_check_drift` | 只读 | 检查 `plan.json` 中的 `resource_drift` 线下漂移记录。 |
| `iac_export_review` | 工作区导出 | 导出附带 `plan.json` SHA-256 锚点的 Markdown + REP v1 发布前变更评审报告。 |

## 配置说明

| 键 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `readOnly` | `boolean` | `true` | 强制只读分析模式，不执行任何云端基础设施写操作。 |
| `maxSummaryBytes` | `number` | `8192` | 单次工具返回给模型的摘要最大字节预算（G8）。 |
| `blockApplyExecution` | `boolean` | `true` | 在 Handler 与 `tools/pre-execute` 双层拦截 `apply`、`destroy`、`state rm` 等变更命令。 |

完整配置与规则细节见 [docs/configuration.md](docs/configuration.md)。

## 生态集成与安全边界

- **本地只读零云端写权限**：仅解析工作区内的 `plan.json` 文件，不要求云账号写凭证，不触碰线上基础设施状态。
- **REP v1 可审计证据**：`iac_export_review` 输出带哈希锚点的结构化评审单，可直接纳入团队发布留痕流程。

## 开发与许可

```bash
pnpm run check
```

运行类型检查、构建、单元测试、`G1–G8` 安全门禁及 11 语 README 同步校验。市场介绍见 [docs/MARKET-zh.md](docs/MARKET-zh.md)，许可条款见 [LICENSE](LICENSE)。
