# ADAPTERS.md — 툴별 설정 위치/포맷 지식

이 문서는 [[project_ai_setup_sync_research]] 메모리(Phase 0, `E:\AI\AI to AI\tork.md`로 코덱스·안티그래비티와 직접 협업해서 조사, 이 컴퓨터의 실제 파일과 대조 검증됨)에서 이관됨. 실제 어댑터 코드는 `adapters/<tool>.js`에 있고, 이 문서는 그 코드가 참고하는 "왜 이 경로인지"의 근거 문서.

**주의**: 코덱스·안티그래비티는 빠르게 바뀌는 pre-1.0 제품. 여기 적힌 경로가 실제로 존재하는지 어댑터 코드가 항상 방어적으로 확인하고, 없으면 조용히 건너뛴다(에러 아님).

## Codex (`~/.codex/` = `C:\Users\User\.codex\` 또는 `~/.codex`)

| 카테고리 | 경로 | 형식 | 스펙 반영 |
|---|---|---|---|
| 전역 지침 | `AGENTS.md`, `AGENTS.override.md` | Markdown | 포함 (있으면 override 우선) |
| 프로젝트 지침 | `<repo>/AGENTS.md` | Markdown | Phase 2 프로젝트 매니페스트 대상 레포에서 각자 포함 |
| 메모리 | `memories/`, `memories_*.sqlite` | SQLite (불투명) | **제외** — 내부 런타임 상태, 직접 읽지 않음 |
| 전역 설정 | `config.toml` | TOML | 포함 (아래 시크릿 필드 제외하고) |
| 훅 | `hooks.json` 또는 `config.toml`의 `[hooks]` | JSON/TOML | 포함 (스크립트 경로만, 내용은 훅 파일 직접 Read) |
| MCP | `config.toml`의 `[mcp_servers.*]` | TOML | 포함, `env` 안의 값은 시크릿 패턴 검사 후 REDACTED |
| 인증 (제외) | `auth.json`, OS credential store | JSON | **절대 포함 안 함** |
| 스킬 | `~/.agents/skills/<name>/SKILL.md` | MD+YAML | 포함 |
| 로그/세션 (제외) | `logs_*.sqlite`, `history.jsonl`, `sessions/`, `state_*.sqlite` | 각종 | **제외** — 프롬프트/경로 등 민감할 수 있음 |

## Antigravity (`.gemini/antigravity-cli/`, `.gemini/antigravity/`, `.gemini/config/`)

구 Gemini CLI(`@google/gemini-cli`)의 공식 후속 제품(2026-05-19 공식 전환 발표). `.gemini\` 홈을 공유하지만 실제 쓰기는 Antigravity 전용 하위폴더에서 일어남.

| 카테고리 | 경로 | 형식 | 스펙 반영 |
|---|---|---|---|
| 전역 지침 | `.gemini/config/AGENTS.md` | Markdown | 보통 비어있음(스펙만 존재) — 있으면 포함 |
| 프로젝트 지침 | `<workspace>/.agents/AGENTS.md` | Markdown | Phase 2 프로젝트 매니페스트 대상 레포에서 각자 포함 |
| 전역 설정 | `.gemini/config/config.json` (`userSettings.globalPermissionGrants`) | JSON | 포함 |
| 세션/워크스페이스 설정 | `.gemini/antigravity-cli/settings.json` (`permissions`, `trustedWorkspaces`) | JSON | 포함 |
| MCP | `.gemini/config/mcp_config.json` | JSON | 포함, env 값 REDACTED 검사 |
| 훅 | 없음 (schedule 도구로 대체) | — | 해당 없음 |
| 인증 (제외) | `.gemini/oauth_creds.json`, `google_accounts.json`, `state.json`, `installation_id` | JSON | **절대 포함 안 함** |
| 메모리/대화 | `antigravity-cli/brain/<id>/.system_generated/logs/transcript.jsonl` | JSON Lines | 선택적 포함 (사람이 읽을 수 있음) — 기본은 제외, 사용자가 원하면 |
| 메모리(내부, 제외) | `knowledge/knowledge.lock`, `brain/*.db`, `*.pb` | 불투명 | **제외** — 코드 인덱싱 락/런타임 DB |
| 스킬 | `.gemini/config/skills/<name>/SKILL.md` 또는 `<workspace>/.agents/skills/` | MD+YAML | 포함 |

## 알려진 한계 (2026-07-29 재검토에서 확인)
- `adapters/redact.js`의 정규식은 `key`/`token`으로 끝나는 필드명이면 실제 값과 상관없이 가린다 (예: `hotkey`, `monkey` 같은 무관한 설정도 오탐 가능). 이건 **의도적으로 과잉 차단 쪽으로 치우친 것** — 실제 시크릿을 놓치는 것보다 무관한 값을 잘못 가리는 게 훨씬 안전하기 때문. 완벽한 구분은 사전 기반 예외처리가 필요한데 지금 단계에선 과설계로 판단해 보류함.

## 최소 수집 점검에서 수정한 것 (2026-07-29, CLAUDE.md 보안 체크리스트 4번)
- 어댑터 번들에 있던 `detectedAt`(홈 디렉터리 절대경로, OS 사용자명 포함) 필드를 제거함 — restore.js든 웹 UI든 아무 데서도 소비하지 않는 순수 미사용 데이터였음 (필요해지면 그때 다시 추가).

## 공통 원칙
- 두 툴 다 인증/토큰 파일은 절대 스펙에 포함하지 않음 (새 환경에서 재로그인 필요 안내만)
- 두 툴 다 SQLite/protobuf 같은 불투명 런타임 상태는 제외 — 포터블한 텍스트(MD/JSON/TOML)만 대상
- 실제 파일 존재 여부는 항상 방어적으로 확인 (없으면 스킵, 에러 내지 않음)
