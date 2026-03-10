/**
 * On plugin init, patches openclaw.json to add the `clawly-model-gateway`
 * model provider entry.  Credentials come from pluginConfig; the model list
 * is derived from `agents.defaults.model` / `agents.defaults.imageModel`
 * already present in the config.
 *
 * This runs synchronously during plugin registration (before gateway_start).
 * OpenClaw loads the config file once at startup, so writing before the
 * gateway fully starts ensures the provider is active on first boot.
 */

import fs from 'node:fs'
import path from 'node:path'

import type {PluginApi} from './index'

export const PROVIDER_NAME = 'clawly-model-gateway'

/** Additional models available through the model gateway (beyond env-configured defaults). */
export const EXTRA_GATEWAY_MODELS: Array<{
  id: string
  name: string
  alias: string
  input: string[]
}> = [
  {
    id: 'moonshotai/kimi-k2.5',
    name: 'moonshotai/kimi-k2.5',
    alias: 'Kimi K2.5',
    input: ['text', 'image'],
  },
  {
    id: 'anthropic/claude-sonnet-4.6',
    name: 'anthropic/claude-sonnet-4.6',
    alias: 'Claude Sonnet 4.6',
    input: ['text', 'image'],
  },
  {
    id: 'anthropic/claude-opus-4.6',
    name: 'anthropic/claude-opus-4.6',
    alias: 'Claude Opus 4.6',
    input: ['text', 'image'],
  },
  {
    id: 'z-ai/glm-5',
    name: 'z-ai/glm-5',
    alias: 'GLM-5',
    input: ['text', 'image'],
  },
  {
    id: 'minimax/minimax-m2.1',
    name: 'minimax/minimax-m2.1',
    alias: 'MiniMax M2.1',
    input: ['text', 'image'],
  },
  {
    id: 'minimax/minimax-m2.5',
    name: 'minimax/minimax-m2.5',
    alias: 'MiniMax M2.5',
    input: ['text', 'image'],
  },
  {
    id: 'qwen/qwen3.5-plus-02-15',
    name: 'qwen/qwen3.5-plus-02-15',
    alias: 'Qwen3.5 Plus',
    input: ['text', 'image'],
  },
]

export function resolveStateDir(api: PluginApi): string {
  return api.runtime.state?.resolveStateDir?.(process.env) ?? process.env.OPENCLAW_STATE_DIR ?? ''
}

export function readOpenclawConfig(configPath: string): Record<string, unknown> {
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf-8'))
  } catch {
    return {}
  }
}

export function writeOpenclawConfig(configPath: string, config: Record<string, unknown>) {
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n')
}

export function patchModelGateway(config: Record<string, unknown>, api: PluginApi): boolean {
  // If provider already exists, check if extra models or aliases need updating.
  // This runs before the credentials check because provisioned sprites have
  // credentials in openclaw.json directly, not in pluginConfig.
  const existingProvider = (config.models as any)?.providers?.[PROVIDER_NAME]
  if (existingProvider) {
    let dirty = false
    const existingModels: Array<{id: string}> = existingProvider.models ?? []
    const existingIds = new Set(existingModels.map((m: {id: string}) => m.id))

    // Append any missing extra models
    for (const m of EXTRA_GATEWAY_MODELS) {
      if (!existingIds.has(m.id)) {
        existingModels.push({id: m.id, name: m.name, input: m.input} as any)
        dirty = true
      }
    }

    // Ensure aliases exist for ALL models (existing + extras)
    const agents = (config.agents ?? {}) as any
    const defaults = agents.defaults ?? {}
    const existingAliases: Record<string, {alias: string}> = defaults.models ?? {}
    for (const m of existingModels) {
      const key = `${PROVIDER_NAME}/${m.id}`
      if (!existingAliases[key]) {
        const extra = EXTRA_GATEWAY_MODELS.find((e) => e.id === m.id)
        existingAliases[key] = {alias: extra?.alias ?? m.id}
        dirty = true
      }
    }

    // Backfill pluginConfig from existing provider credentials (legacy sprites
    // provisioned before plugin config was written during configure phase).
    const cfg = api.pluginConfig as Record<string, unknown> | undefined
    if (
      existingProvider.baseUrl &&
      existingProvider.apiKey &&
      (!cfg?.modelGatewayBaseUrl || !cfg?.modelGatewayToken)
    ) {
      const entries = (config.plugins as any)?.entries?.['clawly-plugins']
      if (entries) {
        entries.config = {
          ...entries.config,
          modelGatewayBaseUrl: existingProvider.baseUrl,
          modelGatewayToken: existingProvider.apiKey,
        }
        dirty = true
        api.logger.info(
          'Model gateway: backfilled pluginConfig from existing provider credentials.',
        )
      }
    }

    if (dirty) {
      existingProvider.models = existingModels
      defaults.models = existingAliases
      agents.defaults = defaults
      config.agents = agents
      api.logger.info(`Model gateway updated: appended missing extra models/aliases.`)
    } else {
      api.logger.info('Model gateway provider already configured.')
    }
    return dirty
  }

  // No existing provider — need pluginConfig credentials to create one
  const cfg = api.pluginConfig as Record<string, unknown> | undefined
  const baseUrl =
    typeof cfg?.modelGatewayBaseUrl === 'string' ? cfg.modelGatewayBaseUrl.replace(/\/$/, '') : ''
  const token = typeof cfg?.modelGatewayToken === 'string' ? cfg.modelGatewayToken : ''

  if (!baseUrl || !token) {
    api.logger.info('Model gateway not configured (missing baseUrl or token), skipping.')
    return false
  }

  // Derive model IDs from agents.defaults
  const defaultModelFull: string = (config.agents as any)?.defaults?.model?.primary ?? ''
  const imageModelFull: string = (config.agents as any)?.defaults?.imageModel?.primary ?? ''

  const prefix = `${PROVIDER_NAME}/`
  const defaultModel = defaultModelFull.startsWith(prefix)
    ? defaultModelFull.slice(prefix.length)
    : defaultModelFull
  const imageModel = imageModelFull.startsWith(prefix)
    ? imageModelFull.slice(prefix.length)
    : imageModelFull

  if (!defaultModel) {
    api.logger.warn('No default model found in agents.defaults — model gateway setup skipped.')
    return false
  }

  const defaultModels =
    defaultModel === imageModel || !imageModel
      ? [{id: defaultModel, name: defaultModel, input: ['text', 'image']}]
      : [
          {id: defaultModel, name: defaultModel, input: ['text']},
          {id: imageModel, name: imageModel, input: ['text', 'image']},
        ]

  const defaultIds = new Set(defaultModels.map((m) => m.id))
  const models = [
    ...defaultModels,
    ...EXTRA_GATEWAY_MODELS.filter((m) => !defaultIds.has(m.id)).map(({id, name, input}) => ({
      id,
      name,
      input,
    })),
  ]

  if (!config.models) config.models = {}
  if (!(config.models as any).providers) (config.models as any).providers = {}
  ;(config.models as any).providers[PROVIDER_NAME] = {
    baseUrl,
    apiKey: token,
    api: 'openai-completions',
    models,
  }

  // Write agents.defaults.models map for UI dropdown aliases
  const agents = (config.agents ?? {}) as any
  const defaults = agents.defaults ?? {}
  const modelsMap: Record<string, {alias: string}> = {
    [`${PROVIDER_NAME}/${defaultModel}`]: {alias: defaultModel},
    ...(imageModel && imageModel !== defaultModel
      ? {[`${PROVIDER_NAME}/${imageModel}`]: {alias: imageModel}}
      : {}),
  }
  for (const m of EXTRA_GATEWAY_MODELS) {
    modelsMap[`${PROVIDER_NAME}/${m.id}`] = {alias: m.alias}
  }
  defaults.models = modelsMap
  agents.defaults = defaults
  config.agents = agents

  api.logger.info(`Model gateway provider configured: ${baseUrl} with ${models.length} model(s).`)
  return true
}

/** Standalone wrapper — reads config, patches, writes. Used by tests. */
export function setupModelGateway(api: PluginApi): void {
  const stateDir = resolveStateDir(api)
  if (!stateDir) {
    api.logger.warn('Cannot resolve state dir — model gateway setup skipped.')
    return
  }

  const configPath = path.join(stateDir, 'openclaw.json')
  const config = readOpenclawConfig(configPath)

  if (!patchModelGateway(config, api)) return

  try {
    writeOpenclawConfig(configPath, config)
  } catch (err) {
    api.logger.error(`Failed to setup model gateway: ${(err as Error).message}`)
  }
}
