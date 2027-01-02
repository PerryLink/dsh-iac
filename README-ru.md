<div align="center">

# dsh-iac

**Строго read-only анализатор рисков Terraform / OpenTofu `plan.json` для DSH: оценка ежемесячной стоимости FinOps, обнаружение дрейфа и экспорт отчёта REP v1**

> Создано для Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-iac-guard`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · **Русский**

</div>

## Основные возможности

- **Сводка изменений и якорь SHA-256**: Разбирает `plan.json` из `terraform show -json` / `tofu show -json`, подсчитывает `create`, `update`, `replace`, `destroy` и фиксирует SHA-256 исходного файла.
- **Поиск критических рисков и публичного доступа**: Выявляет удаление/замену stateful-ресурсов (RDS, S3, KMS, VPC/Subnet), подстановочные политики IAM (`"Action": "*"` / `"Resource": "*"`) и открытие чувствительных портов на `0.0.0.0/0`.
- **Оценка стоимости FinOps и дрейф**: Рассчитывает ежемесячную дельту затрат в USD по встроенным тарифам и проверяет записи `resource_drift`.
- **Строгий read-only и двойная блокировка выполнения**: При `readOnly: true` и `blockApplyExecution: true` по умолчанию блокирует `apply`, `destroy` и `state rm` на уровнях обработчика и `tools/pre-execute`.

## Быстрый старт

Установите плагин в ваш профиль DSH:

```bash
dsh plugin --profile <name> add dsh-iac
```

Укажите локальный файл `plan.json` и запустите `iac_plan_summary`, `iac_diff_risks` и `iac_estimate_cost` перед релизом.

## Встроенные инструменты

| Инструмент | Доступ | Назначение |
| --- | --- | --- |
| `iac_plan_summary` | Только чтение | Разбор `plan.json` со сводкой create, update, replace, destroy и SHA-256. |
| `iac_diff_risks` | Только чтение | Поиск destroy/replace stateful-ресурсов, IAM wildcard и публичных портов `0.0.0.0/0`. |
| `iac_estimate_cost` | Только чтение | Оценка ежемесячной дельты стоимости FinOps (USD/мес) для планируемых изменений. |
| `iac_check_drift` | Только чтение | Проверка внеполосных записей `resource_drift` в `plan.json`. |
| `iac_export_review` | Экспорт в рабочую область | Экспорт структурированного отчёта Markdown + REP v1 с якорем SHA-256 для `plan.json`. |

## Конфигурация

| Ключ | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `readOnly` | `boolean` | `true` | Строгий режим только для чтения без каких-либо операций записи в облачную инфраструктуру. |
| `maxSummaryBytes` | `number` | `8192` | Максимальный размер сводки в байтах, возвращаемой модели (G8). |
| `blockApplyExecution` | `boolean` | `true` | Блокировка `apply`, `destroy` и `state rm` на уровнях обработчика и `tools/pre-execute`. |

Подробности см. в [docs/configuration.md](docs/configuration.md).

## Экосистема и границы безопасности

- **Локальное чтение без прав записи в облако**: Анализирует только локальный `plan.json` без облачных учётных данных записи и без воздействия на инфраструктуру.
- **Аудируемые доказательства REP v1**: `iac_export_review` формирует отчёт с хеш-якорем для предрелизного согласования.

## Разработка и лицензия

```bash
pnpm run check
```

Запускает проверку типов, сборку, модульные тесты, шлюзы `G1–G8` и синхронизацию README на 11 языках. См. [docs/MARKET-en.md](docs/MARKET-en.md) и [LICENSE](LICENSE).
