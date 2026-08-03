// 어댑터 공용 시크릿 필터링 — AI 판단이 아니라 정규식 기반 (더 확정적이고 안전함).
// ai-setup-save/SKILL.md 5번 항목과 동일한 규칙을 코드로 구현.

const KEY_NAME_PATTERN = /((?:token|key|secret|password|credential|accessCode|apiKey)\s*[:=]\s*["']?)([A-Za-z0-9_\-./+=]{8,})(["']?)/gi
const KNOWN_PREFIXES = /\b(sk-[A-Za-z0-9]{10,}|ghp_[A-Za-z0-9]{10,}|gho_[A-Za-z0-9]{10,}|AIza[A-Za-z0-9_-]{10,}|xox[bpoa]-[A-Za-z0-9-]{10,}|Bearer\s+[A-Za-z0-9._-]{10,}|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)\b/g

/**
 * 텍스트(설정 파일 원문 등)에서 시크릿으로 보이는 값을 <REDACTED>로 치환한다.
 * 반환값에 몇 개나 가렸는지 count도 같이 준다 (사용자에게 보고할 때 씀).
 */
function redactText(text) {
  let count = 0
  let out = text.replace(KEY_NAME_PATTERN, (_, pre, _val, post) => {
    count++
    return `${pre}<REDACTED>${post}`
  })
  out = out.replace(KNOWN_PREFIXES, () => {
    count++
    return '<REDACTED>'
  })
  return { text: out, redactedCount: count }
}

module.exports = { redactText }
