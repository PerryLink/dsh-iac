<div align="center">

# dsh-iac

**DSH 向け厳格読み取り専用 Terraform / OpenTofu `plan.json` リスク監査・FinOps 月次コスト試算・ドリフト検知・REP v1 レビュー出力ガード**

> Digital Staff Hub (DSH) `0.3.x / 0.4.x` 対応 · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-iac-guard`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · **日本語** · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## 主な特長

- **変更サマリーと SHA-256 アンカー**：`terraform show -json` / `tofu show -json` で生成した `plan.json` を解析し、`create`・`update`・`replace`・`destroy` 件数と SHA-256 を集計。
- **高リスク変更と公開露出の検出**：RDS・S3・KMS・VPC/Subnet などのステートフル資源の破壊／置換、IAM ワイルドカード（`"Action": "*"` / `"Resource": "*"`）、`0.0.0.0/0` への危険ポート公開を検出。
- **FinOps コスト差分とドリフト検査**：内蔵単価に基づく月次コスト増減（USD/月）を試算し、`resource_drift` による帯域外ドリフトを抽出。
- **厳格読み取り専用と二層実行ブロック**：既定の `readOnly: true` と `blockApplyExecution: true` により、Handler と `tools/pre-execute` の二層で `apply`・`destroy`・`state rm` を遮断。

## クイックスタート

DSH プロファイルにプラグインを追加します。

```bash
dsh plugin --profile <name> add dsh-iac
```

ローカルの `plan.json` を指定し、`iac_plan_summary`、`iac_diff_risks`、`iac_estimate_cost` でリリース前レビューを実施できます。

## 組み込みツール

| ツール | アクセス権限 | 用途 |
| --- | --- | --- |
| `iac_plan_summary` | 読み取り専用 | `plan.json` の追加・更新・置換・削除件数と SHA-256 を集計。 |
| `iac_diff_risks` | 読み取り専用 | ステートフル資源の破壊／置換、IAM ワイルドカード、`0.0.0.0/0` 公開ポートを検出。 |
| `iac_estimate_cost` | 読み取り専用 | 予定されたインフラ変更の月次 FinOps コスト差分（USD/月）を試算。 |
| `iac_check_drift` | 読み取り専用 | `plan.json` に記録された `resource_drift` を検査。 |
| `iac_export_review` | ワークスペース出力 | `plan.json` の SHA-256 アンカー付き Markdown + REP v1 事前レビュー報告書を出力。 |

## 設定

| キー | 型 | 既定値 | 説明 |
| --- | --- | --- | --- |
| `readOnly` | `boolean` | `true` | 厳格な読み取り専用解析を強制し、クラウド書き込みを実行しません。 |
| `maxSummaryBytes` | `number` | `8192` | モデルへ返す要約の最大バイト上限（G8）。 |
| `blockApplyExecution` | `boolean` | `true` | Handler と `tools/pre-execute` の二層で `apply`・`destroy`・`state rm` を遮断。 |

詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

## エコシステムとセキュリティ境界

- **ローカル読み取り専用・クラウド書込権限ゼロ**：ワークスペース内の `plan.json` のみを解析し、クラウド書き込み認証情報や実環境へ一切アクセスしません。
- **REP v1 監査証跡**：`iac_export_review` がハッシュ固定済みのレビュー資料を出力し、リリース承認記録に活用できます。

## 開発とライセンス

```bash
pnpm run check
```

型チェック、ビルド、単体テスト、`G1–G8` ゲート、11 言語 README 同期チェックを実行します。詳細は [docs/MARKET-en.md](docs/MARKET-en.md) および [LICENSE](LICENSE) を参照してください。
