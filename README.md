# dsh-iac

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[English](README-en.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（兼容 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · 严格只读 Terraform / OpenTofu 风险与 FinOps 成本评审插件
<!-- /automd:compat -->

## 简介

`dsh-iac`是面向 Terraform 与 OpenTofu 变更计划的 DeepSeek Harness 严格只读评审插件。插件仅解析 `terraform show -json` 或 `tofu show -json` 导出的 `plan.json`，自动扫描高危变更红线、估算月度 FinOps 成本增量、检测 `resource_drift` 线下漂移，并导出带 SHA-256 锚点的 Markdown + REP v1 发布前评审报告。

> **只读与非执行声明**：本插件永不执行 `terraform apply`、`destroy` 或 `state rm`，不接触云厂商认证凭据；内置 FinOps 成本估算基于参考单价，仅用于变更评审预警，不替代云账单精算。

## 快速上手

1. 安装插件：

```bash
dsh plugin --profile <profile> add dsh-iac
```

2. 在 Profile 中挂载 `cordis.patch.yml`：

```yaml
plugins:
  - id: perrylink-iac-guard
    name: dsh-iac
    config:
      readOnly: true
      maxSummaryBytes: 8192
      blockApplyExecution: true
```

3. 先在工作区导出只读变更计划 JSON：

```bash
terraform plan -out=tfplan && terraform show -json tfplan > plan.json
# OpenTofu 同理：tofu plan -out=tfplan && tofu show -json tfplan > plan.json
```

4. 在会话中发一条只读验活指令（例如：“用 `iac_plan_summary` 和 `iac_diff_risks` 评审 `./plan.json`，并估算月度成本增量”），确认后可用 `iac_export_review` 输出发布前评审报告。


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **高危变更红线扫描（`iac_diff_risks`）**：自动识别有状态资源（RDS、S3、KMS、VPC/Subnet）的 `destroy`/`replace`、IAM 通配符策略（`"Action": "*"` / `"Resource": "*"`）及安全组对 `0.0.0.0/0` 或 `::/0` 暴露 22/3389/3306/5432/6379/27017 等敏感端口。
- **FinOps 月度成本增量估算（`iac_estimate_cost`）**：结合资源增删改动作估算月度费用变化（USD/月）。
- **线下漂移检查（`iac_check_drift`）**：解析 `resource_drift`，提前暴露控制台手工改动。
- **REP v1 评审报告导出（`iac_export_review`）**：输出含 `plan.json` SHA-256 锚点的 Markdown 评审报告，便于 PR 归档留痕。

## 工作原理

1. 通过 `realpath` 防穿越校验读取工作区内的 `plan.json`，计算其 SHA-256 摘要。
2. 对资源变更列表执行脱敏处理（屏蔽 `password`/`secret`/`token`/`private_key` 等敏感键），再运行红线规则、成本估算与漂移检查。
3. 将受 `maxSummaryBytes` 约束的摘要返回对话，或通过 `iac_export_review` 写入 Markdown + REP v1 报告。

## 命令、工具与界面

插件注册 5 个工具，无独立 Web UI 或 CLI 子命令：

| 工具名 | 权限 | 用途 |
| :--- | :--- | :--- |
| `iac_plan_summary` | 只读 | 汇总 `plan.json` 新增/更新/替换/销毁统计与 SHA-256 摘要 |
| `iac_diff_risks` | 只读 | 扫描删库/改网、IAM 通配符与公网敏感端口暴露风险 |
| `iac_estimate_cost` | 只读 | 估算月度 FinOps 成本增量（USD/月） |
| `iac_check_drift` | 只读 | 检测 `resource_drift` 线下人工漂移项 |
| `iac_export_review` | 工作区导出 | 生成 Markdown + REP v1 发布前变更评审报告 |

## 配置

常用配置项：`readOnly`（默认 `true`）、`maxSummaryBytes`（默认 `8192`）、`blockApplyExecution`（默认 `true`）。

完整配置与工具参考见 [配置与工具参考](docs/configuration.md)。

## 安全边界、权限与已知限制

- **声明权限**：`fs:workspace-readonly`、`fs:review-export`。
- **G5 三层防绕过**：Handler 与 `tools/pre-execute` 钩子双重拦截 `apply`、`destroy`、`state rm` 等变命令。
- **G6 零明文凭据**：内置敏感字段脱敏器，自动屏蔽 `password`/`secret`/`token`/`private_key` 等键名；不读取云厂商环境变量。

## 兼容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（兼容 `0.4.1-alpha.1` PTC 默认模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **包管理器**：`pnpm@11.28.5`

## 扩展与进阶

- **嵌入发布前门禁**：在 PR 审查流程中结合 `dsh-forge-git` 或 `dsh-github-bot`，将 `iac_export_review` 生成的 Markdown 摘要贴入评审意见。
- **配合供应链检查**：与 `dsh-sbom` 组合，同时覆盖基础设施变更风险与软件依赖合规。

## FAQ

**插件需要配置 AWS/阿里云 AccessKey 才能运行吗？**
不需要。插件仅解析本地已生成的 `plan.json`，不调用云厂商 API，也不触碰云凭据。

**为什么 `iac_estimate_cost` 的结果和实际账单有出入？**
工具使用内置参考单价进行快速增量预警，不包含企业专属折扣、按量流量费或预留实例抵扣。

## 生态与互操作

`dsh-iac` 属于 [PerryLink](https://github.com/PerryLink) 维护的 DeepSeek Harness 插件家族，与 `dsh-sbom`、`dsh-ops-pilot` 及 `dsh-policylens` 共同构成云原生与企业治理插件套件。

## 开发与许可证

本地全量验证（类型检查、单元测试与 G1–G8 静态门禁）：

```bash
pnpm run check
```

本项目基于 [Apache-2.0](LICENSE) 许可证开源。

<!-- automd:footer -->
<!-- /automd:footer -->
