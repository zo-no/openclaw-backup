/**
 * Config repair RPC: detects and fixes missing/incomplete clawly-model-gateway
 * provider in openclaw.json.
 *
 * Methods:
 * - clawly.config.repair({ dryRun? }) → { ok/repaired, detail }
 */

import path from 'node:path'

import type {PluginApi} from '../types'
import {
  EXTRA_GATEWAY_MODELS,
  PROVIDER_NAME,
  readOpenclawConfig,
  resolveStateDir,
  writeOpenclawConfig,
} from '../model-gateway-setup'

export function registerConfigRepair(api: PluginApi) {
  api.registerGatewayMethod('clawly.config.repair', async ({params, respond}) => {
    const dryRun = params.dryRun === true

    const stateDir = resolveStateDir(api)
    if (!stateDir) {
      respond(true, {
        ...(dryRun ? {ok: false} : {repaired: false}),
        detail: 'Cannot resolve state dir',
      })
      return
    }

    const configPath = path.join(stateDir, 'openclaw.json')
    const config = readOpenclawConfig(configPath)

    // Resolve credentials: prefer api.pluginConfig (in-memory), fall back to
    // the on-disk provider entry or plugin config entry.  After a force-update
    // api.pluginConfig may be empty because it is immutable at runtime, but the
    // backfill in model-gateway-setup writes credentials back to the file.
    const cfg = api.pluginConfig as Record<string, unknown> | undefined
    const providers = (config.models as any)?.providers as Record<string, any> | undefined
    const provider = providers?.[PROVIDER_NAME] as Record<string, unknown> | undefined
    const filePluginCfg = (config.plugins as any)?.entries?.['clawly-plugins']?.config as
      | Record<string, unknown>
      | undefined

    const baseUrl = (
      (typeof cfg?.modelGatewayBaseUrl === 'string' && cfg.modelGatewayBaseUrl) ||
      (typeof provider?.baseUrl === 'string' && provider.baseUrl) ||
      (typeof filePluginCfg?.modelGatewayBaseUrl === 'string' &&
        filePluginCfg.modelGatewayBaseUrl) ||
      ''
    ).replace(/\/$/, '')
    const token =
      (typeof cfg?.modelGatewayToken === 'string' && cfg.modelGatewayToken) ||
      (typeof provider?.apiKey === 'string' && provider.apiKey) ||
      (typeof filePluginCfg?.modelGatewayToken === 'string' && filePluginCfg.modelGatewayToken) ||
      ''

    if (!baseUrl || !token) {
      respond(true, {
        ...(dryRun ? {ok: false} : {repaired: false}),
        detail: 'Plugin config missing modelGatewayBaseUrl or modelGatewayToken — cannot repair',
      })
      return
    }

    // Check current provider state
    const currentBaseUrl = typeof provider?.baseUrl === 'string' ? provider.baseUrl : ''
    const currentApiKey = typeof provider?.apiKey === 'string' ? provider.apiKey : ''

    const needsRepair = !provider || !currentBaseUrl || !currentApiKey

    if (!needsRepair) {
      respond(true, {
        ...(dryRun ? {ok: true} : {repaired: false}),
        detail: 'Provider credentials intact',
      })
      return
    }

    // Dry-run: report status without mutating
    if (dryRun) {
      const missing: string[] = []
      if (!provider) missing.push('provider entry')
      else {
        if (!currentBaseUrl) missing.push('baseUrl')
        if (!currentApiKey) missing.push('apiKey')
      }
      respond(true, {ok: false, detail: `Missing: ${missing.join(', ')}`})
      return
    }

    // Repair: derive models from agents.defaults (same logic as model-gateway-setup)
    const defaultModelFull: string = (config.agents as any)?.defaults?.model?.primary ?? ''
    const imageModelFull: string = (config.agents as any)?.defaults?.imageModel?.primary ?? ''

    const prefix = `${PROVIDER_NAME}/`
    const defaultModel = defaultModelFull.startsWith(prefix)
      ? defaultModelFull.slice(prefix.length)
      : defaultModelFull
    const imageModel = imageModelFull.startsWith(prefix)
      ? imageModelFull.slice(prefix.length)
      : imageModelFull

    const extraModels = EXTRA_GATEWAY_MODELS.map(({id, name, input}) => ({id, name, input}))
    const models = !defaultModel
      ? (provider?.models ?? [])
      : defaultModel === imageModel || !imageModel
        ? [{id: defaultModel, name: defaultModel, input: ['text', 'image']}, ...extraModels]
        : [
            {id: defaultModel, name: defaultModel, input: ['text']},
            {id: imageModel, name: imageModel, input: ['text', 'image']},
            ...extraModels,
          ]

    if (!config.models) config.models = {}
    if (!(config.models as any).providers) (config.models as any).providers = {}
    ;(config.models as any).providers[PROVIDER_NAME] = {
      ...(provider ?? {}),
      baseUrl,
      apiKey: token,
      api: 'openai-completions',
      models,
    }

    // Write agents.defaults.models alias map (mirrors model-gateway-setup)
    if (defaultModel) {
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
    }

    try {
      writeOpenclawConfig(configPath, config)
      api.logger.info(`config.repair: restored provider credentials (baseUrl + apiKey)`)
      respond(true, {repaired: true, detail: 'Provider credentials restored'})
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      api.logger.error(`config.repair: write failed — ${msg}`)
      respond(true, {repaired: false, detail: `Write failed: ${msg}`})
    }
  })

  api.logger.info('config-repair: registered clawly.config.repair')
}
