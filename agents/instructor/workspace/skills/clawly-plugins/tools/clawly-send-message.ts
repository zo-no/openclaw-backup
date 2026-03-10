/**
 * Agent tool: clawly_send_message — send a message to the main session
 * agent from an isolated context (e.g. cron job).
 *
 * - role: "assistant" (default) — injects into transcript via chat.inject (no agent trigger,
 *   since the calling agent has already decided to send)
 * - role: "user" — triggers agent turn via gateway RPC
 */

import type {PluginApi} from '../types'
import {callAgentGateway} from '../gateway/agent'
import {injectAssistantMessage, resolveSessionKey} from '../gateway/inject'

const TOOL_NAME = 'clawly_send_message'

const parameters: Record<string, unknown> = {
  type: 'object',
  required: ['message'],
  properties: {
    message: {type: 'string', description: 'The message to send to the user'},
    agent: {type: 'string', description: 'Target agent ID (default: "clawly")'},
    role: {
      type: 'string',
      enum: ['user', 'assistant'],
      description:
        'Message role. "assistant" (default) injects into transcript as assistant without triggering a run. "user" sends as user and triggers agent run.',
    },
    sessionKey: {
      type: 'string',
      description: 'Session key for assistant injection. Auto-resolved from agent if omitted.',
    },
  },
}

export function registerSendMessageTool(api: PluginApi) {
  api.registerTool({
    name: TOOL_NAME,
    description:
      'Send a message to the user via the main session. Use this from cron jobs or isolated sessions to deliver results to the user. By default injects as an assistant message (no agent run). Set role to "user" to trigger an agent run instead.',
    parameters,
    async execute(_toolCallId, params) {
      const message = typeof params.message === 'string' ? params.message.trim() : ''
      if (!message) {
        return {content: [{type: 'text', text: JSON.stringify({error: 'message is required'})}]}
      }

      const agent = typeof params.agent === 'string' ? params.agent.trim() : 'clawly'
      const role = params.role === 'user' ? 'user' : 'assistant'

      try {
        if (role === 'assistant') {
          const sessionKey =
            typeof params.sessionKey === 'string' && params.sessionKey.trim()
              ? params.sessionKey.trim()
              : await resolveSessionKey(agent, api)
          const result = await injectAssistantMessage({sessionKey, message}, api)
          api.logger.info(
            `${TOOL_NAME}: injected assistant message (${message.length} chars) into session ${sessionKey}`,
          )
          return {
            content: [
              {type: 'text', text: JSON.stringify({sent: true, messageId: result.messageId})},
            ],
          }
        }

        const {ok, runId, error} = await callAgentGateway({message, agentId: agent}, api)
        if (!ok) {
          api.logger.error(`${TOOL_NAME}: failed — ${error}`)
          return {content: [{type: 'text', text: JSON.stringify({sent: false, error})}]}
        }
        api.logger.info(
          `${TOOL_NAME}: delivered message (${message.length} chars) to agent ${agent} (runId: ${runId})`,
        )
        return {content: [{type: 'text', text: JSON.stringify({sent: true, runId})}]}
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        api.logger.error(`${TOOL_NAME}: failed — ${msg}`)
        return {content: [{type: 'text', text: JSON.stringify({sent: false, error: msg})}]}
      }
    },
  })

  api.logger.info(`tool: registered ${TOOL_NAME} agent tool`)
}
