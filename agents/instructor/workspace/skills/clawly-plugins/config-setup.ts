/**
 * On plugin init, patches openclaw.json to set all business config that was
 * previously written by provision's buildConfig().
 *
 * Domain helpers read the pluginConfig, apply enforce or set-if-missing
 * semantics, and write once if anything changed.  This runs before
 * setupModelGateway so agents.defaults.model is available for the model
 * provider setup.
 *
 * Backward compatibility: old sprites have pluginConfig with only 4 fields
 * (skill/model gateway credentials). Helpers check for the new fields and
 * skip gracefully when absent.
 */

import path from 'node:path'

import type {PluginApi} from './index'
import {
  PROVIDER_NAME,
  patchModelGateway,
  readOpenclawConfig,
  resolveStateDir,
  writeOpenclawConfig,
} from './model-gateway-setup'

export interface ConfigPluginConfig {
  agentId?: string
  agentName?: string
  workspaceDir?: string
  defaultModel?: string
  defaultImageModel?: string
  sessionMainKey?: string
  elevenlabsApiKey?: string
  elevenlabsVoiceId?: string
  modelGatewayBaseUrl?: string
  modelGatewayToken?: string
}

function toPC(api: PluginApi): ConfigPluginConfig {
  return (api.pluginConfig ?? {}) as ConfigPluginConfig
}

const DEFAULT_MODEL = `${PROVIDER_NAME}/anthropic/claude-sonnet-4.6`

// ---------------------------------------------------------------------------
// Domain helpers — each returns true when config was mutated
// ---------------------------------------------------------------------------

export function patchAgent(config: Record<string, unknown>, pc: ConfigPluginConfig): boolean {
  if (!pc.agentId) return false

  let dirty = false
  const agents = (config.agents ?? {}) as Record<string, unknown>
  const defaults = (agents.defaults ?? {}) as Record<string, unknown>

  // agents.list: find-or-create entry by id, then enforce our fields only
  const list = (Array.isArray(agents.list) ? agents.list : []) as Record<string, unknown>[]
  let entry = list.find((e) => e.id === pc.agentId)
  if (!entry) {
    entry = {id: pc.agentId}
    list.push(entry)
    dirty = true
  }
  const agentName = pc.agentName ?? 'Clawly'
  if (entry.name !== agentName) {
    entry.name = agentName
    dirty = true
  }
  if (entry.default !== true) {
    entry.default = true
    dirty = true
  }
  const workspace = pc.workspaceDir ?? ''
  if (entry.workspace !== workspace) {
    entry.workspace = workspace
    dirty = true
  }
  if (agents.list !== list) {
    agents.list = list
    dirty = true
  }

  // model: set-if-missing
  if (!defaults.model) {
    defaults.model = {primary: DEFAULT_MODEL}
    dirty = true
  }

  // imageModel: set-if-missing
  if (pc.defaultImageModel && !defaults.imageModel) {
    defaults.imageModel = {
      primary: `${PROVIDER_NAME}/${pc.defaultImageModel}`,
      fallbacks: [],
    }
    dirty = true
  }

  // sandbox.mode: enforce (only set the field we care about)
  const sandbox = (defaults.sandbox ?? {}) as Record<string, unknown>
  if (sandbox.mode !== 'off') {
    sandbox.mode = 'off'
    defaults.sandbox = sandbox
    dirty = true
  }

  // verboseDefault: set-if-missing
  if (defaults.verboseDefault === undefined) {
    defaults.verboseDefault = 'on'
    dirty = true
  }

  if (dirty) {
    agents.defaults = defaults
    config.agents = agents
  }

  return dirty
}

export function patchGateway(config: Record<string, unknown>): boolean {
  let dirty = false
  const gateway = (config.gateway ?? {}) as Record<string, unknown>

  if (gateway.mode !== 'local') {
    gateway.mode = 'local'
    dirty = true
  }

  // http.endpoints.chatCompletions.enabled: enforce (only set the field we care about)
  const http = (gateway.http ?? {}) as Record<string, unknown>
  const endpoints = (http.endpoints ?? {}) as Record<string, unknown>
  const chatCompletions = (endpoints.chatCompletions ?? {}) as Record<string, unknown>
  if (chatCompletions.enabled !== true) {
    chatCompletions.enabled = true
    endpoints.chatCompletions = chatCompletions
    http.endpoints = endpoints
    gateway.http = http
    dirty = true
  }

  // trustedProxies: remove if present.
  // OpenClaw v2026.2.19 hardened resolveClientIp to fail-closed, making
  // trustedProxies: ['0.0.0.0/0'] actively break CLI auto-pair.
  if (gateway.trustedProxies != null) {
    delete gateway.trustedProxies
    dirty = true
  }

  if (dirty) config.gateway = gateway
  return dirty
}

export function patchBrowser(config: Record<string, unknown>): boolean {
  let dirty = false

  // browser: enforce individual fields only
  const browser = (config.browser ?? {}) as Record<string, unknown>
  if (browser.headless !== true) {
    browser.headless = true
    dirty = true
  }
  if (browser.noSandbox !== true) {
    browser.noSandbox = true
    dirty = true
  }
  if (browser.attachOnly !== false) {
    browser.attachOnly = false
    dirty = true
  }
  if (dirty) config.browser = browser

  // commands: enforce individual fields only
  const commands = (config.commands ?? {}) as Record<string, unknown>
  if (commands.restart !== true) {
    commands.restart = true
    config.commands = commands
    dirty = true
  }

  return dirty
}

export function patchSessionMainKey(
  config: Record<string, unknown>,
  pc: ConfigPluginConfig,
): boolean {
  if (!pc.sessionMainKey) return false

  const session = (config.session ?? {}) as Record<string, unknown>
  if (session.mainKey === pc.sessionMainKey) return false

  session.mainKey = pc.sessionMainKey
  config.session = session
  return true
}

export function patchTts(config: Record<string, unknown>, pc: ConfigPluginConfig): boolean {
  const useProxy = !!(pc.modelGatewayBaseUrl && pc.modelGatewayToken)
  const hasDirectKey = !!pc.elevenlabsApiKey
  if (!useProxy && !hasDirectKey) return false

  const targetApiKey = useProxy ? pc.modelGatewayToken! : pc.elevenlabsApiKey!
  const targetBaseUrl = useProxy
    ? `${pc.modelGatewayBaseUrl}/elevenlabs`
    : 'https://api.elevenlabs.io'

  let dirty = false
  const messages = (config.messages ?? {}) as Record<string, unknown>
  const tts = (messages.tts ?? {}) as Record<string, unknown>
  const elevenlabs = (tts.elevenlabs ?? {}) as Record<string, unknown>

  // Credentials: enforce
  if (elevenlabs.apiKey !== targetApiKey) {
    elevenlabs.apiKey = targetApiKey
    dirty = true
  }
  if (elevenlabs.baseUrl !== targetBaseUrl) {
    elevenlabs.baseUrl = targetBaseUrl
    dirty = true
  }
  const voiceId = pc.elevenlabsVoiceId ?? ''
  if (elevenlabs.voiceId !== voiceId) {
    elevenlabs.voiceId = voiceId
    dirty = true
  }

  // Tuning: set-if-missing
  if (tts.auto === undefined) {
    tts.auto = 'tagged'
    dirty = true
  }
  if (tts.mode === undefined) {
    tts.mode = 'final'
    dirty = true
  }
  if (tts.provider === undefined) {
    tts.provider = 'elevenlabs'
    dirty = true
  }
  if (tts.summaryModel === undefined) {
    tts.summaryModel = DEFAULT_MODEL
    dirty = true
  }
  if (tts.modelOverrides === undefined) {
    tts.modelOverrides = {enabled: true}
    dirty = true
  }
  if (tts.maxTextLength === undefined) {
    tts.maxTextLength = 4000
    dirty = true
  }
  if (tts.timeoutMs === undefined) {
    tts.timeoutMs = 30000
    dirty = true
  }
  if (tts.prefsPath === undefined) {
    tts.prefsPath = '~/.openclaw/settings/tts.json'
    dirty = true
  }

  // elevenlabs tuning: set-if-missing
  if (elevenlabs.modelId === undefined) {
    elevenlabs.modelId = 'eleven_multilingual_v2'
    dirty = true
  }
  if (elevenlabs.seed === undefined) {
    elevenlabs.seed = 42
    dirty = true
  }
  if (elevenlabs.applyTextNormalization === undefined) {
    elevenlabs.applyTextNormalization = 'auto'
    dirty = true
  }
  if (elevenlabs.languageCode === undefined) {
    elevenlabs.languageCode = 'en'
    dirty = true
  }
  if (elevenlabs.voiceSettings === undefined) {
    elevenlabs.voiceSettings = {
      stability: 0.5,
      similarityBoost: 0.75,
      style: 0.0,
      useSpeakerBoost: true,
      speed: 1.0,
    }
    dirty = true
  }

  if (dirty) {
    tts.elevenlabs = elevenlabs
    messages.tts = tts
    config.messages = messages
  }

  return dirty
}

export function patchWebSearch(config: Record<string, unknown>, pc: ConfigPluginConfig): boolean {
  if (!pc.modelGatewayBaseUrl || !pc.modelGatewayToken) return false

  let dirty = false
  const tools = (config.tools ?? {}) as Record<string, unknown>
  const web = (tools.web ?? {}) as Record<string, unknown>
  const search = (web.search ?? {}) as Record<string, unknown>
  const perplexity = (search.perplexity ?? {}) as Record<string, unknown>

  // Provider: enforce
  if (search.provider !== 'perplexity') {
    search.provider = 'perplexity'
    dirty = true
  }

  // Perplexity credentials: enforce (nested under search.perplexity)
  if (perplexity.apiKey !== pc.modelGatewayToken) {
    perplexity.apiKey = pc.modelGatewayToken
    dirty = true
  }
  if (perplexity.baseUrl !== pc.modelGatewayBaseUrl) {
    perplexity.baseUrl = pc.modelGatewayBaseUrl
    dirty = true
  }

  // Perplexity model: set-if-missing
  if (perplexity.model === undefined) {
    perplexity.model = 'perplexity/sonar-pro'
    dirty = true
  }

  // Tuning: set-if-missing
  if (search.maxResults === undefined) {
    search.maxResults = 5
    dirty = true
  }
  if (search.timeoutSeconds === undefined) {
    search.timeoutSeconds = 30
    dirty = true
  }

  if (dirty) {
    search.perplexity = perplexity
    web.search = search
    tools.web = web
    config.tools = tools
  }

  return dirty
}

export function patchSession(config: Record<string, unknown>): boolean {
  let dirty = false

  // session.dmScope: enforce
  const session = (config.session ?? {}) as Record<string, unknown>
  if (session.dmScope !== 'per-channel-peer') {
    session.dmScope = 'per-channel-peer'
    config.session = session
    dirty = true
  }

  // tools.sessions.visibility: enforce
  const tools = (config.tools ?? {}) as Record<string, unknown>
  const sessions = (tools.sessions ?? {}) as Record<string, unknown>
  if (sessions.visibility !== 'agent') {
    sessions.visibility = 'agent'
    tools.sessions = sessions
    config.tools = tools
    dirty = true
  }

  return dirty
}

// ---------------------------------------------------------------------------
// Entry point — single read, patch all, single write
// ---------------------------------------------------------------------------

export function setupConfig(api: PluginApi): void {
  const stateDir = resolveStateDir(api)
  if (!stateDir) {
    api.logger.warn('Cannot resolve state dir — config setup skipped.')
    return
  }

  const configPath = path.join(stateDir, 'openclaw.json')
  const config = readOpenclawConfig(configPath)
  const pc = toPC(api)

  let dirty = false
  dirty = patchAgent(config, pc) || dirty
  dirty = patchGateway(config) || dirty
  dirty = patchBrowser(config) || dirty
  dirty = patchSessionMainKey(config, pc) || dirty
  dirty = patchSession(config) || dirty
  dirty = patchTts(config, pc) || dirty
  dirty = patchWebSearch(config, pc) || dirty
  dirty = patchModelGateway(config, api) || dirty

  if (!dirty) {
    api.logger.info('Config setup: no changes needed.')
    return
  }

  try {
    writeOpenclawConfig(configPath, config)
    api.logger.info('Config setup: patched openclaw.json.')
  } catch (err) {
    api.logger.error(`Config setup failed: ${(err as Error).message}`)
  }
}
