// Codex(~/.codex) 어댑터 — ADAPTERS.md 참고.
// 알려진 포맷이라 AI 판단 없이 코드로 읽는다 (설계 원칙: 아는 포맷은 코드, 판단 필요한 것만 AI).

const fs = require('fs')
const path = require('path')
const os = require('os')
const { redactText } = require('./redact')

function readIfExists(p) {
  try {
    return fs.readFileSync(p, 'utf8')
  } catch {
    return null
  }
}

function codexHome() {
  return path.join(os.homedir(), '.codex')
}

/**
 * 현재 컴퓨터에 코덱스가 실제로 설치/사용된 흔적이 있는지 (AGENTS.md나 config.toml 존재 여부로 판단)
 */
function detectCodex() {
  const home = codexHome()
  return fs.existsSync(path.join(home, 'AGENTS.md')) || fs.existsSync(path.join(home, 'config.toml'))
}

/**
 * 실제 ~/.codex 폴더를 읽어서 정규화된 번들을 만든다.
 * 반환값은 spec.json의 crossAiIntegrations[].bundle 에 들어갈 형태.
 */
function readCodexBundle() {
  const home = codexHome()
  let totalRedacted = 0
  const excluded = []

  const globalAgents = readIfExists(path.join(home, 'AGENTS.md'))
  const overrideAgents = readIfExists(path.join(home, 'AGENTS.override.md'))

  const configTomlRaw = readIfExists(path.join(home, 'config.toml'))
  let configToml = null
  if (configTomlRaw) {
    const r = redactText(configTomlRaw)
    configToml = r.text
    totalRedacted += r.redactedCount
  }

  const hooksJsonRaw = readIfExists(path.join(home, 'hooks.json'))
  let hooksJson = null
  if (hooksJsonRaw) {
    const r = redactText(hooksJsonRaw)
    hooksJson = r.text
    totalRedacted += r.redactedCount
  }

  // 명시적으로 제외하는 것들 — 근거 확인용으로 존재 여부만 기록 (내용은 절대 안 읽음)
  for (const excludedPath of ['auth.json', 'memories', 'history.jsonl', 'sessions', 'logs_1.sqlite', 'logs_2.sqlite']) {
    if (fs.existsSync(path.join(home, excludedPath))) excluded.push(excludedPath)
  }

  return {
    tool: 'codex',
    instructions: { global: globalAgents, override: overrideAgents },
    settings: { configToml },
    hooks: { hooksJson },
    excluded,
    _meta: { redactedCount: totalRedacted },
  }
}

module.exports = { detectCodex, readCodexBundle, codexHome }
