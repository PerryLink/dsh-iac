<div align="center">

# dsh-iac

**Analizador estrictamente de solo lectura de `plan.json` de Terraform / OpenTofu para DSH: riesgos, estimación mensual FinOps, detección de drift y exportación REP v1**

> Diseñado para Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-iac-guard`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · **Español** · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## Aspectos destacados

- **Resumen de cambios y ancla SHA-256**: Analiza `plan.json` de `terraform show -json` / `tofu show -json` para resumir `create`, `update`, `replace` y `destroy` con resumen SHA-256.
- **Detección de riesgos y exposición pública**: Señala destrucción/reemplazo en recursos con estado (RDS, S3, KMS, VPC/Subnet), políticas IAM con comodines (`"Action": "*"` / `"Resource": "*"`) y exposición `0.0.0.0/0` en puertos sensibles.
- **Delta mensual FinOps y drift**: Estima el impacto mensual en USD con tarifas de referencia integradas e inspecciona entradas `resource_drift`.
- **Solo lectura estricto y bloqueo en doble capa**: Con `readOnly: true` y `blockApplyExecution: true` por defecto, bloquea `apply`, `destroy` y `state rm` tanto en el handler como en `tools/pre-execute`.

## Inicio rápido

Instala el complemento en tu perfil de DSH:

```bash
dsh plugin --profile <name> add dsh-iac
```

Indica un archivo local `plan.json` para ejecutar `iac_plan_summary`, `iac_diff_risks` e `iac_estimate_cost` antes de publicar.

## Herramientas integradas

| Herramienta | Acceso | Propósito |
| --- | --- | --- |
| `iac_plan_summary` | Solo lectura | Analizar `plan.json` y resumir conteos de create, update, replace y destroy con SHA-256. |
| `iac_diff_risks` | Solo lectura | Detectar destrucción/reemplazo con estado, comodines IAM y exposición `0.0.0.0/0`. |
| `iac_estimate_cost` | Solo lectura | Estimar el delta mensual FinOps en USD para los cambios planificados. |
| `iac_check_drift` | Solo lectura | Inspeccionar registros `resource_drift` fuera de banda en `plan.json`. |
| `iac_export_review` | Exportación local | Exportar un informe estructurado Markdown + REP v1 anclado al SHA-256 de `plan.json`. |

## Configuración

| Clave | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `readOnly` | `boolean` | `true` | Impone análisis estrictamente de solo lectura sin escrituras en infraestructura cloud. |
| `maxSummaryBytes` | `number` | `8192` | Presupuesto máximo en bytes para resúmenes devueltos al modelo (G8). |
| `blockApplyExecution` | `boolean` | `true` | Bloquea `apply`, `destroy` y `state rm` en las capas de handler y `tools/pre-execute`. |

Consulta [docs/configuration.md](docs/configuration.md) para más detalles.

## Ecosistema y límites de seguridad

- **Solo lectura local sin credenciales de escritura**: Lee únicamente archivos `plan.json` del espacio de trabajo sin tocar la infraestructura real.
- **Evidencia auditable REP v1**: `iac_export_review` produce informes de revisión con ancla criptográfica listos para aprobación previa al despliegue.

## Desarrollo y licencia

```bash
pnpm run check
```

Ejecuta typecheck, compilación, pruebas unitarias, compuertas `G1–G8` y verificación sincronizada de README en 11 idiomas. Consulta [docs/MARKET-en.md](docs/MARKET-en.md) y [LICENSE](LICENSE).
