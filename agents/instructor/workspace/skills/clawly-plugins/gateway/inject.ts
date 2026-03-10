/**
 * Assistant-role message injection — inject messages into the chat transcript
 * as role: "assistant" without triggering an agent run.
 *
 * Wraps the core `chat.inject` OpenClaw gateway method.
 * Used by clawly-send-message tool.
 */

import {$} from 'zx'
import type {PluginApi} from '../types'
import {stripCliLogs} from '../lib/stripCliLogs'

$.verbose = false

interface InjectParams {
  sessionKey: string
  message: string
  label?: string
}

interface InjectResult {
  ok: boolean
  messageId: string
}

/**
 * Inject a message into the chat transcript as role: "assistant".
 * Calls the core `chat.inject` gateway method via CLI.
 */
export async function injectAssistantMessage(
  params: InjectParams,
  api: PluginApi,
): Promise<InjectResult> {
  const rpcParams = JSON.stringify({
    sessionKey: params.sessionKey,
    message: params.message,
    ...(params.label ? {label: params.label} : {}),
  })

  try {
    const result = await $`openclaw gateway call chat.inject --json --params ${rpcParams}`
    const jsonStr = stripCliLogs(result.stdout)
    const parsed = JSON.parse(jsonStr)
    return {ok: parsed.ok ?? true, messageId: parsed.messageId ?? ''}
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    api.logger.error(`inject: chat.inject failed — ${msg}`)
    throw new Error(`chat.inject failed: ${msg}`)
  }
}

/**
 * Resolve the session key for an agent via `sessions.resolve`.
 */
export async function resolveSessionKey(agentId: string, api: PluginApi): Promise<string> {
  try {
    const rpcParams = JSON.stringify({key: 'main', agentId})
    const result = await $`openclaw gateway call sessions.resolve --json --params ${rpcParams}`
    const jsonStr = stripCliLogs(result.stdout)
    const parsed = JSON.parse(jsonStr)
    if (parsed.key) return parsed.key
    throw new Error(`sessions.resolve returned no key for agentId=${agentId}`)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    api.logger.error(`inject: sessions.resolve failed — ${msg}`)
    throw new Error(`sessions.resolve failed: ${msg}`)
  }
}
