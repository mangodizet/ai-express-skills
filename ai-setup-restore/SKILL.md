---
name: ai-setup-restore
description: spec.json(ai-setup-save로 만든 스펙 문서)을 읽어서 로컬 AI 코딩 툴 설정(지침/메모리/설정/MCP)을 재현한다. 새 컴퓨터에서 이전 세팅을 복원하거나, 복원 로직을 테스트할 때 사용한다.
---

# AI Express — Restore

이 스킬은 `ai-setup-save`가 만든 spec.json을 읽어서, 그 내용을 로컬 파일로 다시 풀어쓴다. 파일을 그대로 덮어쓰지 않고, 기존에 이미 있는 설정과 충돌하면 사용자에게 확인받는다.

## 실행 순서

### 0. 서버에서 받아온 경우 — 먼저 복호화 (Phase 4)
- `/api/spec/download`로 받은 `spec` 필드는 암호화된 묶음(`{salt, iv, authTag, ciphertext, ...}`)이다. 사용자에게 저장할 때 썼던 패스프레이즈를 물어보고, 이 스킬 폴더의 `lib/crypto.js`가 내보내는 `decryptSpec(encrypted, passphrase)`로 복호화한 뒤 아래 단계를 진행한다.
- 복호화 실패(인증 태그 불일치)하면 패스프레이즈가 틀렸다는 뜻 — 재시도 받되, 서버는 이걸 판단할 수 없으므로 재시도 횟수를 서버가 제한하지 않는다는 것도 참고.

### 1. 대상 확인
- 사용자에게 spec.json 경로와 **복원 대상 홈 디렉터리**를 확인한다. 인자로 안 주어지면 기본값은 `~/.claude`이지만, **테스트 목적이면 반드시 사용자가 지정한 별도 폴더를 대상으로 삼는다.** 실제 `~/.claude`를 덮어쓰기 전에는 항상 먼저 물어본다.

### 2. 지침 파일 복원
- `spec.instructions.global` → `<대상>/CLAUDE.md`
- 대상에 이미 CLAUDE.md가 있으면 덮어쓰지 말고 차이를 보여주고 병합 여부를 물어본다.

### 3. 메모리 복원
- `spec.memory[]`의 각 항목을 `<대상>/projects/<project-hash>/memory/<name>.md`로 복원 (frontmatter 포함)
- `MEMORY.md` 인덱스도 각 항목의 name/description으로 재생성

### 4. 설정 복원
- `spec.settings.permissions` → `<대상>/settings.json`의 해당 필드에 병합 (전체 덮어쓰기 금지, 기존 값과 합침)
- `spec.settings.hookScripts[]` → 각 스크립트를 `<대상>`에 복원하되, **대상 OS가 원본과 다르면 그대로 복사하지 말고 내용을 보고 그 OS에 맞는 형태로 다시 작성한다** (예: `.ps1` → 대상이 Mac/Linux면 `.sh`로 재작성, 로직은 유지). `<REDACTED:...>` 값은 빈 값으로 두고 "새로 설정 필요" 항목으로 사용자에게 목록으로 알려준다.

### 5. MCP 복원
- `spec.mcpServers` → `<대상>/.mcp.json`에 병합. `<REDACTED:...>`로 표시된 env 값은 빈 채로 두고 마지막에 "이 MCP 서버들은 인증을 다시 설정해야 해요" 목록으로 안내.

### 6. 크로스 AI 복원
- `spec.crossAiIntegrations[]`에 포함된 항목이 있으면, 그 AI 툴 쪽 어댑터 지식(이 스킬 폴더의 `lib/ADAPTERS.md` 참고)으로 해당 파일들도 복원. 어댑터 지식이 없으면 사용자에게 그 AI 툴의 설정 위치를 물어본다.

### 6b. 프로젝트 복원 (Phase 2)
- `spec.projects[]` 목록을 사용자에게 보여주고 복원 위치(기본: 대상 홈 옆 프로젝트 폴더)를 확인받는다
- 각 항목을 `git clone <remote>`로 복제. clone 후 원본과 diff해서 내용이 일치하는지 확인 (줄바꿈 스타일 차이는 정상, 무시)
- remote가 없거나 접근 안 되는 항목은 스킵하고 목록으로 안내

### 7. 검증
- 복원이 끝나면 원본 spec과 복원된 파일들을 비교해서 빠진 항목이 없는지 확인하고, 결과를 요약해서 사용자에게 보고한다 (복원된 항목 수, 재설정 필요한 시크릿 목록, 스킵된 항목).
