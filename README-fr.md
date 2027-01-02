<div align="center">

# dsh-iac

**Analyseur strictement en lecture seule de `plan.json` Terraform / OpenTofu pour DSH : risques, estimation mensuelle FinOps, détection de dérive et export REP v1**

> Conçu pour Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-iac-guard`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · **Français** · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## Points forts

- **Synthèse des changements et ancre SHA-256** : Analyse `plan.json` issu de `terraform show -json` / `tofu show -json` pour résumer `create`, `update`, `replace` et `destroy` avec empreinte SHA-256.
- **Détection des risques élevés et expositions publiques** : Signale les destructions/remplacements sur ressources à état (RDS, S3, KMS, VPC/Subnet), les politiques IAM génériques (`"Action": "*"` / `"Resource": "*"`) et l'exposition `0.0.0.0/0` sur ports sensibles.
- **Delta FinOps mensuel et dérive** : Estime l'impact mensuel en USD via les tarifs de référence intégrés et inspecte `resource_drift`.
- **Lecture seule stricte et blocage double couche** : Avec `readOnly: true` et `blockApplyExecution: true` par défaut, bloque `apply`, `destroy` et `state rm` au niveau du handler et de `tools/pre-execute`.

## Démarrage rapide

Installez le plugin dans votre profil DSH :

```bash
dsh plugin --profile <name> add dsh-iac
```

Indiquez un fichier local `plan.json` pour exécuter `iac_plan_summary`, `iac_diff_risks` et `iac_estimate_cost` avant mise en production.

## Outils intégrés

| Outil | Accès | Rôle |
| --- | --- | --- |
| `iac_plan_summary` | Lecture seule | Analyser `plan.json` et résumer create, update, replace et destroy avec empreinte SHA-256. |
| `iac_diff_risks` | Lecture seule | Détecter destroy/replace à état, jokers IAM et exposition `0.0.0.0/0` sur ports sensibles. |
| `iac_estimate_cost` | Lecture seule | Estimer le delta mensuel FinOps en USD des changements planifiés. |
| `iac_check_drift` | Lecture seule | Inspecter les entrées `resource_drift` hors bande dans `plan.json`. |
| `iac_export_review` | Export local | Exporter un rapport structuré Markdown + REP v1 ancré au SHA-256 de `plan.json`. |

## Configuration

| Clé | Type | Défaut | Description |
| --- | --- | --- | --- |
| `readOnly` | `boolean` | `true` | Impose une analyse strictement en lecture seule sans écriture sur l'infrastructure cloud. |
| `maxSummaryBytes` | `number` | `8192` | Budget maximal en octets pour les résumés renvoyés au modèle (G8). |
| `blockApplyExecution` | `boolean` | `true` | Bloque `apply`, `destroy` et `state rm` dans les couches handler et `tools/pre-execute`. |

Voir [docs/configuration.md](docs/configuration.md) pour tous les détails.

## Écosystème et périmètre de sécurité

- **Lecture seule locale, zéro écriture cloud** : Lit uniquement les fichiers `plan.json` de l'espace de travail sans identifiants d'écriture cloud ni modification d'infrastructure réelle.
- **Preuve auditable REP v1** : `iac_export_review` génère des rapports de revue ancrés par empreinte, prêts pour la validation avant déploiement.

## Développement et licence

```bash
pnpm run check
```

Exécute le contrôle de types, la compilation, les tests unitaires, les portes `G1–G8` et la synchronisation des README en 11 langues. Voir [docs/MARKET-en.md](docs/MARKET-en.md) et [LICENSE](LICENSE).
