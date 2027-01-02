<div align="center">

# dsh-iac

**Analisador estritamente somente leitura de `plan.json` do Terraform / OpenTofu para DSH: riscos, estimativa mensal FinOps, detecção de drift e exportação REP v1**

> Feito para Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-iac-guard`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · **Português** · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## Destaques

- **Resumo de mudanças e âncora SHA-256**: Analisa `plan.json` de `terraform show -json` / `tofu show -json` resumindo `create`, `update`, `replace` e `destroy` com digest SHA-256.
- **Detecção de alto risco e exposição pública**: Sinaliza destruição/substituição em recursos com estado (RDS, S3, KMS, VPC/Subnet), políticas IAM curinga (`"Action": "*"` / `"Resource": "*"`) e exposição `0.0.0.0/0` em portas sensíveis.
- **Delta mensal FinOps e drift**: Estima o impacto mensal em USD usando preços de referência embutidos e inspeciona entradas `resource_drift`.
- **Somente leitura estrito e bloqueio em camada dupla**: Com `readOnly: true` e `blockApplyExecution: true` por padrão, bloqueia `apply`, `destroy` e `state rm` no handler e em `tools/pre-execute`.

## Início rápido

Instale o plugin no seu perfil DSH:

```bash
dsh plugin --profile <name> add dsh-iac
```

Informe um `plan.json` local para executar `iac_plan_summary`, `iac_diff_risks` e `iac_estimate_cost` antes do lançamento.

## Ferramentas integradas

| Ferramenta | Acesso | Finalidade |
| --- | --- | --- |
| `iac_plan_summary` | Somente leitura | Analisar `plan.json` e resumir contagens de create, update, replace e destroy com SHA-256. |
| `iac_diff_risks` | Somente leitura | Detectar destroy/replace de recursos com estado, curingas IAM e exposição `0.0.0.0/0`. |
| `iac_estimate_cost` | Somente leitura | Estimar o delta mensal FinOps em USD das alterações planejadas. |
| `iac_check_drift` | Somente leitura | Inspecionar registros `resource_drift` fora de banda em `plan.json`. |
| `iac_export_review` | Exportação local | Exportar relatório estruturado Markdown + REP v1 ancorado ao SHA-256 do `plan.json`. |

## Configuração

| Chave | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `readOnly` | `boolean` | `true` | Impõe análise estritamente somente leitura sem executar escritas na infraestrutura em nuvem. |
| `maxSummaryBytes` | `number` | `8192` | Orçamento máximo em bytes para resumos retornados ao modelo (G8). |
| `blockApplyExecution` | `boolean` | `true` | Bloqueia `apply`, `destroy` e `state rm` nas camadas de handler e `tools/pre-execute`. |

Consulte [docs/configuration.md](docs/configuration.md) para detalhes completos.

## Ecossistema e fronteira de segurança

- **Somente leitura local, zero acesso de escrita na nuvem**: Lê apenas arquivos `plan.json` do workspace sem exigir credenciais de escrita ou alterar a infraestrutura real.
- **Evidência auditável REP v1**: `iac_export_review` gera relatórios de revisão com âncora hash prontos para aprovação pré-lançamento.

## Desenvolvimento e licença

```bash
pnpm run check
```

Executa typecheck, build, testes unitários, gates `G1–G8` e verificação sincronizada dos READMEs em 11 idiomas. Veja [docs/MARKET-en.md](docs/MARKET-en.md) e [LICENSE](LICENSE).
