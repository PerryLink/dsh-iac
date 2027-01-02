<div align="center">

# dsh-iac

**面向 DSH 的嚴格唯讀 Terraform / OpenTofu `plan.json` 風險稽核、FinOps 月度成本估算、漂移偵測與 REP v1 評審匯出守衛**

> 適配 Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-iac-guard`

[简体中文](README.md) · [English](README-en.md) · **繁體中文** · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## 核心特性

- **變更全量摘要與 SHA-256 錨點**：解析 `terraform show -json` / `tofu show -json` 產生的 `plan.json`，彙整 `create`、`update`、`replace`、`destroy` 資源數量與來源檔雜湊摘要。
- **高危風險與公網暴露掃描**：識別 RDS、S3、KMS、VPC/Subnet 等有狀態資源銷毀/替換、IAM 萬用字元原則（`"Action": "*"` / `"Resource": "*"`）及安全群組對 `0.0.0.0/0` 開放 22/3389/3306/5432/6379/27017 等敏感埠。
- **FinOps 月度成本與漂移稽核**：依內建參考單價估算計畫變更的月度費用增量（USD/月），並解析 `resource_drift` 線下人工漂移項目。
- **嚴格唯讀與雙層執行阻斷**：預設 `readOnly: true` 與 `blockApplyExecution: true`，於 Handler 與 `tools/pre-execute` 雙層攔截 `apply`、`destroy`、`state rm` 等破壞性變更。

## 快速開始

將外掛安裝到你的 DSH Profile：

```bash
dsh plugin --profile <name> add dsh-iac
```

安裝後直接指定本機 `plan.json` 路徑，即可呼叫 `iac_plan_summary`、`iac_diff_risks` 與 `iac_estimate_cost` 完成發佈前評審。

## 內建工具

| 工具 | 存取權限 | 用途 |
| --- | --- | --- |
| `iac_plan_summary` | 唯讀 | 解析 `plan.json`，彙整新增、更新、替換與銷毀資源統計及 SHA-256 摘要。 |
| `iac_diff_risks` | 唯讀 | 掃描有狀態資源銷毀/替換、IAM 萬用字元提權及 `0.0.0.0/0` 高危埠公網暴露。 |
| `iac_estimate_cost` | 唯讀 | 依資源規格變化估算月度 FinOps 成本增量（USD/月）。 |
| `iac_check_drift` | 唯讀 | 檢查 `plan.json` 中的 `resource_drift` 線下漂移紀錄。 |
| `iac_export_review` | 工作區匯出 | 匯出附帶 `plan.json` SHA-256 錨點的 Markdown + REP v1 發佈前變更評審報告。 |

## 配置說明

| 鍵 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `readOnly` | `boolean` | `true` | 強制唯讀分析模式，不執行任何雲端基礎設施寫入操作。 |
| `maxSummaryBytes` | `number` | `8192` | 單次工具回傳給模型的摘要最大位元組預算（G8）。 |
| `blockApplyExecution` | `boolean` | `true` | 於 Handler 與 `tools/pre-execute` 雙層攔截 `apply`、`destroy`、`state rm` 等變更指令。 |

完整設定與規則細節見 [docs/configuration.md](docs/configuration.md)。

## 生態整合與安全邊界

- **本機唯讀零雲端寫權限**：僅解析工作區內的 `plan.json`，不需要雲帳號寫入憑證，不觸碰線上基礎設施狀態。
- **REP v1 可稽核證據**：`iac_export_review` 產出帶雜湊錨點的結構化評審單，可直接納入團隊發佈留痕流程。

## 開發與授權

```bash
pnpm run check
```

執行型別檢查、建置、單元測試、`G1–G8` 安全門禁及 11 語 README 同步檢核。市場介紹見 [docs/MARKET-zh.md](docs/MARKET-zh.md)，授權條款見 [LICENSE](LICENSE)。
