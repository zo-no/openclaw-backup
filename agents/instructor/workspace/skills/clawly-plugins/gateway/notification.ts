/**
 * Expo push notification support — stores the device push token
 * and sends notifications via Expo's push API.
 *
 * Methods:
 * - clawly.notification.setToken({ token }) → { registered: boolean }
 * - clawly.notification.send({ body, title?, data? }) → { sent: boolean }
 *
 * Internal: sendPushNotification({ body, title?, data? })
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {$} from 'zx'
import type {PluginApi} from '../types'
import {stripCliLogs} from '../lib/stripCliLogs'

$.verbose = false

/** Extract the first emoji from a string, or null if none found. */
const EMOJI_RE =
  /(?:\p{Emoji_Presentation}|\p{Emoji}\uFE0F)(?:\u200d(?:\p{Emoji_Presentation}|\p{Emoji}\uFE0F))*/u
function extractEmoji(value: string | undefined): string | null {
  if (!value) return null
  return value.match(EMOJI_RE)?.[0] ?? null
}

const TOKEN_DIR = path.join(os.homedir(), '.openclaw', 'clawly')
const TOKEN_FILE = path.join(TOKEN_DIR, 'expo-push-token.json')
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send'

function persistToken(token: string, api: PluginApi): void {
  try {
    fs.mkdirSync(TOKEN_DIR, {recursive: true})
    fs.writeFileSync(TOKEN_FILE, JSON.stringify({token}, null, 2))
  } catch (err) {
    api.logger.warn(
      `notification: failed to persist token: ${err instanceof Error ? err.message : String(err)}`,
    )
  }
}

export function getPushToken(): string | null {
  try {
    if (fs.existsSync(TOKEN_FILE)) {
      const data = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf-8'))
      if (typeof data.token === 'string' && data.token) {
        return data.token
      }
    }
  } catch {}
  return null
}

/**
 * Fetch agent display identity (name, emoji) via gateway RPC.
 * Returns null on failure so the caller can fall back to defaults.
 */
export async function getAgentIdentity(
  agentId: string | undefined,
): Promise<{name?: string; emoji?: string} | null> {
  if (!agentId) return null
  try {
    const rpcParams = JSON.stringify({agentId})
    const result = await $`openclaw gateway call agent.identity.get --json --params ${rpcParams}`
    const parsed = JSON.parse(stripCliLogs(result.stdout))
    return {
      name: typeof parsed.name === 'string' ? parsed.name : undefined,
      emoji: typeof parsed.emoji === 'string' ? parsed.emoji : undefined,
    }
  } catch {
    return null
  }
}

/**
 * Build a push notification title from agent identity.
 * Falls back to "🦞 Clawly" when identity is unavailable.
 */
export async function resolveAgentTitle(agentId?: string): Promise<string> {
  const identity = await getAgentIdentity(agentId)
  const emoji = extractEmoji(identity?.emoji) ?? '🦞'
  return `${emoji} ${identity?.name ?? 'Clawly'}`
}

export async function sendPushNotification(
  opts: {body: string; title?: string; agentId?: string; data?: Record<string, unknown>},
  api: PluginApi,
  extras?: Record<string, unknown>,
): Promise<boolean> {
  const token = getPushToken()
  if (!token) {
    api.logger.warn('notification: no push token registered, skipping notification')
    return false
  }

  const title = opts.title ?? (await resolveAgentTitle(opts.agentId))

  try {
    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        to: token,
        sound: 'default',
        title,
        body: opts.body,
        data: opts.data,
        ...extras,
      }),
    })
    const json = await res.json()

    if (!res.ok) {
      api.logger.error(`notification: push failed — ${res.status} ${res.statusText}`)
      return false
    }

    api.logger.info(`notification: push sent — "${opts.body}"`)
    return true
  } catch (err) {
    api.logger.error(
      `notification: push failed — ${err instanceof Error ? err.message : String(err)}`,
    )
    return false
  }
}

export function registerNotification(api: PluginApi) {
  api.registerGatewayMethod('clawly.notification.setToken', async ({params, respond}) => {
    const token = typeof params.token === 'string' ? params.token.trim() : ''

    if (!token) {
      respond(false, undefined, {code: 'invalid_params', message: 'token is required'})
      return
    }

    persistToken(token, api)
    api.logger.info('notification: push token registered')
    respond(true, {registered: true})
  })

  api.registerGatewayMethod('clawly.notification.send', async ({params, respond}) => {
    const body = typeof params.body === 'string' ? params.body.trim() : ''

    if (!body) {
      respond(false, undefined, {code: 'invalid_params', message: 'body is required'})
      return
    }

    const title = typeof params.title === 'string' ? params.title : undefined
    const data =
      typeof params.data === 'object' && params.data !== null
        ? (params.data as Record<string, unknown>)
        : undefined

    const sent = await sendPushNotification({body, title, data}, api)
    respond(sent, {sent})
  })

  api.logger.info(
    'notification: registered clawly.notification.setToken + clawly.notification.send',
  )
}
