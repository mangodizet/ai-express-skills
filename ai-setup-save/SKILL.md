---
name: ai-setup-save
description: 현재 로컬 AI 코딩 툴(Claude Code 등)의 지침/메모리/설정/MCP를 읽어서 이식 가능한 스펙 문서(spec.json)로 정리한다. 컴퓨터를 옮기거나 백업할 때, 또는 사용자가 "AI 세팅 저장해줘"라고 할 때 사용한다.
---

# AI Express — Save

이 스킬은 지금 실행 중인 AI 툴 자신의 설정을 읽어서, 파일을 그대로 복사하는 대신 **이해한 내용을 구조화된 스펙 문서**로 정리한다. 그대로 복사하지 않는 이유: 다른 OS/다른 AI 툴로 복원할 때 그대로 못 옮기는 부분(훅 스크립트 언어, 파일 경로 등)이 있고, 비밀값을 실수로 옮기면 안 되기 때문.

## 실행 순서

### 1. 지침 파일 읽기
- 전역: `~/.claude/CLAUDE.md`
- (있으면) 현재 프로젝트: `<project>/CLAUDE.md`
- 내용을 그대로 보존 (이미 사람이 쓴 텍스트라 번역/가공 불필요)

### 2. 메모리 읽기
- `~/.claude/projects/<현재 프로젝트 경로 해시>/memory/MEMORY.md` 인덱스와 그 안에서 링크된 모든 `*.md` 파일
- 각 메모리 파일의 frontmatter(name/description/type)와 본문 전체를 포함

### 3. 설정값 읽기 (+ 시크릿 필터링, 아래 5번 규칙 적용)
- `~/.claude/settings.json`, `~/.claude/settings.local.json` — 권한(permissions), 훅(hooks) 설정
- 훅에 등록된 스크립트 파일(`.ps1`, `.sh` 등)이 있으면 **반드시 Read 도구로 읽은 내용을 한 글자도 빠짐없이 그대로 스펙에 포함한다. 기억나는 대로 요약해서 다시 타이핑하지 않는다** (Phase 1 테스트에서 이걸 어겨서 restore 후 원본과 diff가 생기는 문제를 실제로 겪었음 — 주석/가드 조건이 누락됐었음). "무엇을 하는 스크립트인지" 요약은 `purpose` 필드에 별도로 남기고, `content` 필드는 원문 그대로.

### 4. MCP 설정 읽기 (+ 시크릿 필터링)
- `~/.claude/.mcp.json`
- 서버 정의에 커스텀 실행 스크립트(`*-mcp-start.cmd` 등)가 딸려있으면 같이 포함

### 5. 시크릿 필터링 규칙 (반드시 적용, AI 판단이 아니라 아래 패턴 기준으로 기계적으로)
아래에 해당하는 값은 **절대 스펙에 원문으로 포함하지 않는다.** 대신 `<REDACTED:이유>` 로 치환하고, "이 필드는 새 환경에서 재설정 필요"라고 표시만 남긴다.
- 키 이름에 `token`, `key`, `secret`, `password`, `credential`, `accessCode`, `apiKey` 등이 포함된 필드의 값
- `sk-`, `ghp_`, `gho_`, `AIza`, `xox[bpoa]-`, `Bearer ` 로 시작하는 문자열
- JWT처럼 보이는 문자열 (`eyJ`로 시작하고 `.`이 2개 이상 있는 것)
- 20자 이상의 hex/base64로만 이루어진 문자열이 `=`, `:` 뒤에 오는 경우
- `~/.claude/.credentials.json` 파일 자체는 통째로 제외 (읽지도 않음)

### 6. 다른 AI 연동 감지
- 위에서 읽은 내용(특히 메모리) 중에 다른 AI 툴(Codex, Antigravity, Gemini 등)과의 연동을 암시하는 내용이 있으면, 그 내용을 사용자에게 보여주고 "이 AI도 스펙에 포함할까요?"라고 물어본다.
- 포함하기로 하면 해당 AI 툴의 설정도 위 1~5번과 같은 방식으로 읽어서 스펙에 추가한다 (파일 경로 지식은 이 스킬 폴더의 `lib/ADAPTERS.md` 참고 — 없으면 사용자에게 물어봄).

### 7. 프로젝트 매니페스트 (Phase 2)
- 사용자에게 프로젝트들이 모여있는 폴더 경로를 물어본 뒤(예: `~/dev`, `~/projects`), 그 안을 스캔해서 git repo 아닌 폴더는 사용자에게 **하나씩 확인받고** `git init` + 커밋
- git이든 아니든 원격(remote)이 없는 레포는 사용자 확인 후 `mcp__github__create_repository`(private: true)로 비공개 레포 생성 → `git remote add origin` + `git push -u origin <branch>`
- **push 전에 반드시 시크릿 스캔** (`ghp_`, `gho_`, `AIza`, `xox`, private key 패턴 등 + `git ls-files`로 커밋된 `.env` 파일 유무 확인). 걸리면 사용자에게 먼저 알리고 절대 push 안 함
- **git remote URL에 토큰이 평문으로 박혀있는지도 항상 확인** (`git remote -v`) — 실제로 한 번 발견된 적 있음, [[feedback_credential_scan]] 참고
- 이미 원격 있는 레포는 그대로 매니페스트에만 기록 (건드리지 않음)
- 실제로 코드 프로젝트가 아닌 폴더(스크린샷 모음 등)는 매니페스트 대상에서 제외
- 완성된 매니페스트는 스펙의 `projects[]`에 `{name, remote, localPath, branch, wasGitBefore, note}` 형태로 기록
- **한 번에 전부 처리하지 말고, 대상 목록을 먼저 사용자에게 보여주고 확인받은 후 진행** (여러 레포를 한꺼번에 만드는 건 되돌리기 까다로운 작업이라 범위를 사용자가 직접 통제해야 함)

### 8. 규모 메타데이터 계산
- 메모리 파일 개수, CLAUDE.md 줄 수, MCP 서버 개수, 훅 개수, 연동된 AI 툴 개수를 세서 `_meta` 필드에 별도로 담는다 (본문과 분리 — 나중에 암호화해도 이 메타데이터는 평문으로 노출 가능하게 하기 위함)

### 9. 최종 확인 후 저장
- 완성된 스펙을 사용자에게 요약해서 보여주고 (몇 개 항목, 시크릿 몇 개 걸러냈는지, 다른 AI 포함 여부)
- 로컬 파일로만 저장할 거면 사용자가 지정한 경로(기본값: `./spec.json`)에 저장. **`ai-express` 레포 안에 저장하는 경우 절대 git add/commit 하지 않는다.**

### 10. 서버 업로드 시 — 반드시 암호화 (Phase 4)
- 서버(`/api/spec/upload`)로 보낼 때는 스펙 전체를 **절대 평문으로 보내지 않는다.**
- 이 스킬 폴더의 `lib/crypto.js`가 내보내는 `encryptSpec(specObj, passphrase)`로 암호화한 결과(`{encVersion, algorithm, salt, iv, authTag, ciphertext}`)를 `spec` 필드에 담아 업로드. `meta`(규모 통계)만 평문으로 같이 보낸다.
- **패스프레이즈는 사용자에게 직접 물어본다** (기존 걸 재사용할지, 새로 만들지 확인). 절대 spec.json이나 메모리, 대화 로그에 남기지 않는다. 사용자가 패스프레이즈를 잊으면 그 스펙은 복구 불가능하다는 걸 명확히 안내한다.
- 업로드 직전에 "이 패스프레이즈를 잊으면 아무도(우리 서버 포함) 복호화 못 해요"라고 한 번 더 확인받는다.

## 출력 스펙 형식 (spec.json)

```json
{
  "specVersion": 1,
  "savedAt": "<ISO date>",
  "sourceTool": "claude-code",
  "sourceOS": "windows",
  "instructions": { "global": "<CLAUDE.md 전문>", "project": "<있으면>" },
  "memory": [ { "name": "...", "type": "...", "description": "...", "content": "..." } ],
  "settings": { "permissions": {...}, "hooksDescription": "...", "hookScripts": [ {"path": "...", "purpose": "...", "content": "..."} ] },
  "mcpServers": { "...": {...} },
  "crossAiIntegrations": [ { "tool": "codex", "note": "...", "included": true } ],
  "_meta": { "memoryCount": 0, "claudeMdLines": 0, "mcpServerCount": 0, "hookCount": 0, "linkedAiTools": 0 }
}
```
