# AI Express — skills

AI 코딩 툴(Claude Code, Codex, Antigravity 등)의 지침·메모리·설정·MCP를 [AI Express](https://web-snowy-nine-31.vercel.app)에 저장해뒀다가, 새 컴퓨터에서 그대로 복원하는 Claude Code 스킬 2개입니다.

- `ai-setup-save` — 지금 로컬 설정을 읽어서 스펙으로 정리하고, 원하면 AI Express에 암호화해서 업로드합니다.
- `ai-setup-restore` — AI Express에서(또는 로컬 spec.json에서) 스펙을 받아와 설정을 복원합니다.

## 설치

```
npx skills add mangodizet/ai-express-skills --skill ai-setup-save
npx skills add mangodizet/ai-express-skills --skill ai-setup-restore
```

설치 후 Claude Code에서 `/ai-setup-save`, `/ai-setup-restore`로 실행할 수 있습니다.

## 사용

1. https://web-snowy-nine-31.vercel.app 에서 GitHub 로그인 → "+ 내 AI (저장)"로 1회용 코드 발급
2. `/ai-setup-save <코드>` 실행 — 로컬 설정을 스펙으로 정리해서 보여준 뒤, 패스프레이즈로 암호화해서 업로드
3. 새 컴퓨터에서 웹에서 "적용하기"로 복원 코드 발급 → `/ai-setup-restore <코드>` 실행

패스프레이즈는 서버로 전송되지 않고, 잊으면 아무도(서버 포함) 복호화할 수 없습니다.
