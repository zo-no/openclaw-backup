/**
 * Shared helpers for plugins that proxy to the Clawly skill-gateway backend.
 */

import type {PluginApi} from './index'

export type GatewayCfg = {baseUrl: string; token: string}

export type HandlerResult = {ok: boolean; data?: unknown; error?: {code: string; message: string}}

export function getGatewayConfig(api: PluginApi): GatewayCfg {
  const cfg = api.pluginConfig && typeof api.pluginConfig === 'object' ? api.pluginConfig : {}
  const c = cfg as Record<string, unknown>
  const baseUrl =
    typeof c.skillGatewayBaseUrl === 'string'
      ? (c.skillGatewayBaseUrl as string).replace(/\/$/, '')
      : ''
  const token = typeof c.skillGatewayToken === 'string' ? (c.skillGatewayToken as string) : ''
  return {baseUrl, token}
}

export async function gatewayFetch(
  cfg: GatewayCfg,
  path: string,
  init?: RequestInit,
): Promise<Response> {
  return fetch(`${cfg.baseUrl}${path}`, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
  })
}

export function toToolResult(result: HandlerResult) {
  return {content: [{type: 'text', text: JSON.stringify(result.ok ? result.data : result.error)}]}
}
