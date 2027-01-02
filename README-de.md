<div align="center">

# dsh-iac

**Strikt schreibgeschützter Terraform-/OpenTofu-`plan.json`-Risikoanalysator, FinOps-Monatskostenschätzer, Drift-Detektor und REP-v1-Review-Exporter für DSH**

> Entwickelt für Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-iac-guard`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · **Deutsch** · [Русский](README-ru.md)

</div>

## Highlights

- **Änderungsübersicht & SHA-256-Anker**: Parst `plan.json` aus `terraform show -json` / `tofu show -json` und fasst `create`, `update`, `replace` und `destroy` samt SHA-256-Prüfsumme zusammen.
- **Hochrisiko- & Öffentlichkeits-Scan**: Erkennt destruktives `destroy`/`replace` bei zustandsbehafteten Ressourcen (RDS, S3, KMS, VPC/Subnet), IAM-Wildcards (`"Action": "*"` / `"Resource": "*"`) und `0.0.0.0/0`-Freigaben sensibler Ports.
- **FinOps-Kostendelta & Drift-Prüfung**: Schätzt monatliche USD-Kostenänderungen über eingebaute Referenzpreise und prüft `resource_drift`-Einträge.
- **Strikter Nur-Lese-Modus & doppelte Ausführungssperre**: Standardmäßig `readOnly: true` und `blockApplyExecution: true` sperren `apply`, `destroy` und `state rm` im Handler und in `tools/pre-execute`.

## Schnellstart

Installiere das Plugin in deinem DSH-Profil:

```bash
dsh plugin --profile <name> add dsh-iac
```

Übergib eine lokale `plan.json`-Datei, um `iac_plan_summary`, `iac_diff_risks` und `iac_estimate_cost` vor dem Release auszuführen.

## Integrierte Werkzeuge

| Werkzeug | Zugriff | Zweck |
| --- | --- | --- |
| `iac_plan_summary` | Nur-Lese | `plan.json` parsen und Create-, Update-, Replace- und Destroy-Zahlen mit SHA-256 zusammenfassen. |
| `iac_diff_risks` | Nur-Lese | Zerstörung/Ersetzung zustandsbehafteter Ressourcen, IAM-Wildcards und `0.0.0.0/0`-Portfreigaben erkennen. |
| `iac_estimate_cost` | Nur-Lese | Monatliches FinOps-USD-Kostendelta geplanter Infrastrukturänderungen schätzen. |
| `iac_check_drift` | Nur-Lese | Out-of-Band-`resource_drift`-Einträge in `plan.json` prüfen. |
| `iac_export_review` | Workspace-Export | Strukturierten Markdown- + REP-v1-Pre-Release-Prüfbericht mit `plan.json`-SHA-256 exportieren. |

## Konfiguration

| Schlüssel | Typ | Standard | Beschreibung |
| --- | --- | --- | --- |
| `readOnly` | `boolean` | `true` | Erzwingt strikte Nur-Lese-Analyse ohne Schreibzugriff auf Cloud-Infrastruktur. |
| `maxSummaryBytes` | `number` | `8192` | Maximales Byte-Budget für an das Modell zurückgegebene Zusammenfassungen (G8). |
| `blockApplyExecution` | `boolean` | `true` | Sperrt `apply`, `destroy` und `state rm` in Handler- und `tools/pre-execute`-Schicht. |

Vollständige Details findest du in [docs/configuration.md](docs/configuration.md).

## Ökosystem & Sicherheitsgrenze

- **Lokal schreibgeschützt, kein Cloud-Schreibzugriff**: Liest ausschließlich lokale `plan.json`-Dateien ohne Cloud-Schreibzugangsdaten oder Änderungen an Produktivsystemen.
- **REP-v1-Nachweise**: `iac_export_review` erzeugt hash-verankerte Prüfberichte für Freigabe-Workflows vor dem Rollout.

## Entwicklung & Lizenz

```bash
pnpm run check
```

Führt Typecheck, Build, Unit-Tests, `G1–G8`-Gates und die 11-sprachige README-Synchronitätsprüfung aus. Siehe [docs/MARKET-en.md](docs/MARKET-en.md) und [LICENSE](LICENSE).
