<div align="center">

# dsh-iac

**DSH용 엄격한 읽기 전용 Terraform / OpenTofu `plan.json` 리스크 감사, FinOps 월간 비용 추정, 드리프트 탐지 및 REP v1 리뷰 내보내기 가드**

> Digital Staff Hub (DSH) `0.3.x / 0.4.x` 지원 · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-iac-guard`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · **한국어** · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## 주요 기능

- **변경 요약 및 SHA-256 앵커**: `terraform show -json` / `tofu show -json`으로 생성된 `plan.json`을 분석해 `create`, `update`, `replace`, `destroy` 건수와 원본 SHA-256 해시를 요약합니다.
- **고위험 변경 및 퍼블릭 노출 탐지**: RDS, S3, KMS, VPC/Subnet 등 상태 저장 리소스의 삭제/교체, IAM 와일드카드(`"Action": "*"` / `"Resource": "*"`), `0.0.0.0/0` 민감 포트 노출을 탐지합니다.
- **FinOps 비용 증감 및 드리프트 점검**: 내장 기준 단가로 월간 비용 변화(USD/월)를 추정하고 `resource_drift` 항목을 점검합니다.
- **엄격한 읽기 전용 및 이중 실행 차단**: 기본값 `readOnly: true`와 `blockApplyExecution: true`로 핸들러와 `tools/pre-execute` 이중 계층에서 `apply`, `destroy`, `state rm` 실행을 차단합니다.

## 빠른 시작

DSH 프로필에 플러그인을 설치합니다:

```bash
dsh plugin --profile <name> add dsh-iac
```

로컬 `plan.json` 경로를 지정해 `iac_plan_summary`, `iac_diff_risks`, `iac_estimate_cost`로 배포 전 검토를 수행하세요.

## 내장 도구

| 도구 | 접근 권한 | 용도 |
| --- | --- | --- |
| `iac_plan_summary` | 읽기 전용 | `plan.json`의 생성·수정·교체·삭제 리소스 수와 SHA-256 요약. |
| `iac_diff_risks` | 읽기 전용 | 상태 저장 리소스 삭제/교체, IAM 와일드카드 권한 및 `0.0.0.0/0` 포트 노출 스캔. |
| `iac_estimate_cost` | 읽기 전용 | 계획된 인프라 변경의 월간 FinOps 비용 변화(USD/월) 추정. |
| `iac_check_drift` | 읽기 전용 | `plan.json`에 기록된 `resource_drift` 드리프트 항목 점검. |
| `iac_export_review` | 워크스페이스 내보내기 | `plan.json` SHA-256 앵커가 포함된 Markdown + REP v1 배포 전 검토 보고서 내보내기. |

## 설정

| 키 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `readOnly` | `boolean` | `true` | 클라우드 인프라 쓰기를 수행하지 않는 엄격한 읽기 전용 분석 모드. |
| `maxSummaryBytes` | `number` | `8192` | 모델에 반환하는 요약의 최대 바이트 예산(G8). |
| `blockApplyExecution` | `boolean` | `true` | 핸들러와 `tools/pre-execute` 이중 계층에서 `apply`, `destroy`, `state rm` 명령 차단. |

자세한 내용은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 생태계 및 보안 경계

- **로컬 읽기 전용·클라우드 쓰기 권한 없음**: 워크스페이스 내 `plan.json`만 분석하며 클라우드 쓰기 자격증명이나 실제 인프라를 건드리지 않습니다.
- **REP v1 감사 증적**: `iac_export_review`가 해시 앵커가 포함된 구조화 검토 보고서를 생성해 배포 승인 증빙으로 활용할 수 있습니다.

## 개발 및 라이선스

```bash
pnpm run check
```

타입 검사, 빌드, 단위 테스트, `G1–G8` 게이트 및 11개 언어 README 동기화 검사를 실행합니다. [docs/MARKET-en.md](docs/MARKET-en.md) 및 [LICENSE](LICENSE)를 참고하세요.
