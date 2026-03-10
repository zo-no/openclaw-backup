/**
 * Offline push notification on agent_end — sends a push notification
 * when an agent run completes and the mobile client is disconnected.
 *
 * Hook: agent_end → check presence → filter noise → send Expo push if offline
 *
 * Skips push for messages the mobile UI would filter (heartbeat acks,
 * NO_REPLY, compaction markers, etc.) — mirrors shouldFilterMessage()
 * logic from apps/mobile/lib/messageFilter.ts.
 */

import type {PluginApi} from '../types'
import {sendPushNotification} from './notification'
import {isClientOnline} from './presence'

/**
 * Extract the last assistant message's full text from a messages array.
 * Handles both string and `{type:'text', text}[]` content formats.
 * Returns the collapsed (newlines → spaces) but untruncated text, or null.
 */
export function getLastAssistantText(messages: unknown): string | null {
  if (!Array.isArray(messages)) return null

  // Walk backwards to find the last assistant message
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i]
    if (typeof msg !== 'object' || msg === null) continue
    if ((msg as any).role !== 'assistant') continue

    const content = (msg as any).content
    let text: string | undefined

    if (typeof content === 'string') {
      text = content
    } else if (Array.isArray(content)) {
      // Concatenate all text parts
      text = content
        .filter((p: any) => typeof p === 'object' && p !== null && p.type === 'text')
        .map((p: any) => p.text)
        .join('')
    }

    // Collapse newlines → spaces, trim. Return even if empty — this IS
    // the last assistant message; returning '' lets the filter catch it.
    const collapsed = (text ?? '').replace(/\n+/g, ' ').trim()
    return collapsed
  }

  return null
}

/**
 * Extract the last assistant message text and truncate to `maxLen` chars.
 * Convenience wrapper around `getLastAssistantText`.
 */
export function getLastAssistantPreview(messages: unknown, maxLen = 140): string | null {
  const text = getLastAssistantText(messages)
  if (!text) return null
  if (text.length <= maxLen) return text
  return `${text.slice(0, maxLen)}…`
}

// ── Push-filter: skip push for messages the mobile UI would hide ──

/**
 * Check whether the assistant message text is "noise" that the mobile
 * UI would filter out via shouldFilterMessage(). If true, skip the push
 * so the user isn't woken for nothing.
 *
 * Only covers assistant-role filter reasons — user-role triggers (heartbeat
 * prompt, memory flush, etc.) are not directly available on the event.
 */
export function shouldSkipPushForMessage(text: string): string | null {
  const trimmed = text.trim()

  // Agent replied with empty content — mobile hides as "emptyAssistant"
  if (trimmed === '') return 'empty assistant'

  // Agent sentinel "nothing to say" — mobile hides as "silentReply"
  if (trimmed === 'NO_REPLY') return 'silent reply'

  // Heartbeat acknowledgment (HEARTBEAT_OK as ending sentinel) — only skip if no substantial content before it
  if (/HEARTBEAT_OK[\p{P}\s]*$/u.test(text)) {
    const stripped = text.replace(/HEARTBEAT_OK[\p{P}\s]*$/u, '').trim()
    if (stripped.length === 0) return 'heartbeat ack'
  }

  // Agent echoed system prompt metadata — mobile hides as "systemPromptLeak"
  if (text.includes('Conversation info (untrusted metadata)')) return 'system prompt leak'

  return null
}

export function registerOfflinePush(api: PluginApi) {
  api.on('agent_end', async (event: Record<string, unknown>, ctx?: Record<string, unknown>) => {
    try {
      // Skip if client is still connected — they got the response in real-time.
      const online = await isClientOnline()
      if (online) return

      // Extract full assistant text for filtering and preview.
      const fullText = getLastAssistantText(event.messages)

      // Skip if the message would be filtered by the mobile UI.
      if (fullText != null) {
        const reason = shouldSkipPushForMessage(fullText)
        if (reason) {
          api.logger.info(`offline-push: skipped (filtered: ${reason})`)
          return
        }
      }

      // agentId and sessionKey live on ctx (PluginHookAgentContext), not event.
      const sessionKey = typeof ctx?.sessionKey === 'string' ? ctx.sessionKey : undefined
      const agentId = typeof ctx?.agentId === 'string' ? ctx.agentId : undefined

      // Only send push for the main clawly mobile session — skip channel
      // sessions (telegram, slack, discord, etc.) which have their own delivery.
      if (sessionKey !== undefined && sessionKey !== 'agent:clawly:main') {
        api.logger.info(`offline-push: skipped (non-main session: ${sessionKey})`)
        return
      }

      const cleaned = fullText?.replace(/HEARTBEAT_OK[\p{P}\s]*$/u, '').trim() ?? null
      const preview = cleaned && cleaned.length > 140 ? `${cleaned.slice(0, 140)}…` : cleaned
      const body = preview || 'Your response is ready'

      const sent = await sendPushNotification(
        {
          body,
          agentId,
          data: {
            type: 'agent_end',
            ...(sessionKey ? {sessionKey} : {}),
          },
        },
        api,
      )

      if (sent) {
        api.logger.info(`offline-push: notified (session=${sessionKey ?? 'unknown'})`)
      }
    } catch (err) {
      api.logger.error(`offline-push: ${err instanceof Error ? err.message : String(err)}`)
    }
  })

  api.logger.info('offline-push: registered agent_end hook')
}
