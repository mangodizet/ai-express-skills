// Antigravity(.gemini) 어댑터 — ADAPTERS.md 참고.
// 알려진 포맷이라 AI 판단 없이 코드로 읽는다.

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

function geminiHome() {
  return path.join(os.homedir(), '.gemini')
}

function detectAntigravity() {
  const home = geminiHome()
  return fs.existsSync(path.join(home, 'antigravity-cli')) || fs.existsSync(path.join(home, 'antigravity'))
}

function readAntigravityBundle() {
  const home = geminiHome()
  let totalRedacted = 0
  const excluded = []

  const globalAgents = readIfExists(path.join(home, 'config', 'AGENTS.md'))

  const configJsonRaw = readIfExists(path.join(home, 'config', 'config.json'))
  let configJson = null
  if (configJsonRaw) {
    const r = redactText(configJsonRaw)
    configJson = r.text
    totalRedacted += r.redactedCount
  }

  const cliSettingsRaw = readIfExists(path.join(home, 'antigravity-cli', 'settings.json'))
  let cliSettings = null
  if (cliSettingsRaw) {
    const r = redactText(cliSettingsRaw)
    cliSettings = r.text
    totalRedacted += r.redactedCount
  }

  const mcpConfigRaw = readIfExists(path.join(home, 'config', 'mcp_config.json'))
  let mcpConfig = null
  if (mcpConfigRaw && mcpConfigRaw.trim().length > 0) {
    const r = redactText(mcpConfigRaw)
    mcpConfig = r.text
    totalRedacted += r.redactedCount
  }

  // 제외 대상 — 존재 여부만 기록, 내용은 절대 안 읽음
  const excludeCandidates = [
    'oauth_creds.json',
    'google_accounts.json',
    'state.json',
    'installation_id',
    path.join('antigravity-cli', 'installation_id'),
    path.join('antigravity', 'knowledge', 'knowledge.lock'),
    path.join('antigravity-cli', 'knowledge', 'knowledge.lock'),
  ]
  for (const rel of excludeCandidates) {
    if (fs.existsSync(path.join(home, rel))) excluded.push(rel)
  }

  return {
    tool: 'antigravity',
    instructions: { global: globalAgents },
    settings: { configJson, cliSettings },
    mcpServers: { raw: mcpConfig },
    excluded,
    _meta: { redactedCount: totalRedacted },
  }
}

module.exports = { detectAntigravity, readAntigravityBundle, geminiHome }
