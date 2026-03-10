/**
 * Agent messaging gateway methods — send messages to the agent from
 * external callers (cron, other agents) and optionally push-notify
 * when the mobile client is offline.
 *
 * Uses `openclaw gateway call agent` (gateway RPC) instead of
 * `openclaw agent --message` for richer parameter support
 * (extraSystemPrompt, sessionKey, lane, spawnedBy, etc.).
 *
 * Methods:
 * - clawly.agent.send  — trigger agent turn via gateway RPC
 * - clawly.agent.echo  — echo-wrapped agent message (bypasses LLM)
 */

import {$} from 'zx'
import type {PluginApi} from '../types'
import {stripCliLogs} from '../lib/stripCliLogs'
import {sendPushNotification} from './notification'
import {isClientOnline} from './presence'

// Suppress zx default stdout logging
$.verbose = false

// ── Shared agent gateway call ────────────────────────────────────

export interface AgentCallParams {
  message: string
  agentId?: string
  sessionKey?: string
  extraSystemPrompt?: string
  label?: string
  spawnedBy?: string
  lane?: string
}

export interface AgentCallResult {
  ok: boolean
  runId?: string
  error?: string
}

/**
 * Trigger an agent turn via `openclaw gateway call agent`.
 * Exported so other modules (e.g. clawly_send_message tool) can reuse.
 */
export async function callAgentGateway(
  params: AgentCallParams,
  api: PluginApi,
): Promise<AgentCallResult> {
  const rpcParams = JSON.stringify({
    message: params.message,
    ...(params.agentId ? {agentId: params.agentId} : {}),
    ...(params.sessionKey ? {sessionKey: params.sessionKey} : {}),
    ...(params.extraSystemPrompt ? {extraSystemPrompt: params.extraSystemPrompt} : {}),
    ...(params.label ? {label: params.label} : {}),
    ...(params.spawnedBy ? {spawnedBy: params.spawnedBy} : {}),
    ...(params.lane ? {lane: params.lane} : {}),
    idempotencyKey: crypto.randomUUID(),
  })

  try {
    const result = await $`openclaw gateway call agent --json --params ${rpcParams}`
    const jsonStr = stripCliLogs(result.stdout)
    const parsed = JSON.parse(jsonStr)
    return {ok: true, runId: parsed.runId}
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    api.logger.error(`agent-send: gateway call agent failed — ${msg}`)
    return {ok: false, error: msg}
  }
}

// ── clawly.agent.send / clawly.agent.echo ────────────────────────

interface AgentSendParams {
  message: string
  agent?: string
  sessionKey?: string
  extraSystemPrompt?: string
  label?: string
  spawnedBy?: string
  lane?: string
  notificationMessage?: string
}

interface AgentSendResult {
  ok: boolean
  runId?: string
  online: boolean
  pushSent: boolean
}

async function handleAgentSend(
  rawMessage: string,
  params: AgentSendParams,
  api: PluginApi,
): Promise<AgentSendResult> {
  const {ok, runId} = await callAgentGateway(
    {
      message: rawMessage,
      agentId: params.agent || 'clawly',
      sessionKey: params.sessionKey,
      extraSystemPrompt: params.extraSystemPrompt,
      label: params.label,
      spawnedBy: params.spawnedBy,
      lane: params.lane,
    },
    api,
  )

  const online = await isClientOnline()

  let pushSent = false
  if (!online && params.notificationMessage) {
    pushSent = await sendPushNotification({body: params.notificationMessage}, api)
  }

  return {ok, ...(runId ? {runId} : {}), online, pushSent}
}

function parseString(val: unknown): string | undefined {
  return typeof val === 'string' ? val.trim() || undefined : undefined
}

export function registerAgentSend(api: PluginApi) {
  // clawly.agent.send — trigger an agent turn via gateway RPC
  api.registerGatewayMethod('clawly.agent.send', async ({params, respond}) => {
    const message = typeof params.message === 'string' ? params.message.trim() : ''
    if (!message) {
      respond(false, undefined, {code: 'invalid_params', message: 'message is required'})
      return
    }

    const result = await handleAgentSend(
      message,
      {
        message,
        agent: parseString(params.agent),
        sessionKey: parseString(params.sessionKey),
        extraSystemPrompt:
          typeof params.extraSystemPrompt === 'string' ? params.extraSystemPrompt : undefined,
        label: parseString(params.label),
        spawnedBy: parseString(params.spawnedBy),
        lane: parseString(params.lane),
        notificationMessage:
          typeof params.notificationMessage === 'string' ? params.notificationMessage : undefined,
      },
      api,
    )
    respond(result.ok, result)
  })

  // clawly.agent.echo — send an echo-wrapped message (bypasses LLM)
  api.registerGatewayMethod('clawly.agent.echo', async ({params, respond}) => {
    const message = typeof params.message === 'string' ? params.message.trim() : ''
    if (!message) {
      respond(false, undefined, {code: 'invalid_params', message: 'message is required'})
      return
    }

    const echoMessage = `/clawly_echo ${message}`
    const result = await handleAgentSend(
      echoMessage,
      {
        message: echoMessage,
        agent: parseString(params.agent),
        notificationMessage:
          typeof params.notificationMessage === 'string' ? params.notificationMessage : undefined,
      },
      api,
    )
    respond(result.ok, result)
  })

  api.logger.info('agent-send: registered clawly.agent.send + clawly.agent.echo methods')
}
