/**
 * Agent tool: clawly_is_user_online — check if the user's mobile
 * device is currently connected to the OpenClaw gateway.
 *
 */

import type {PluginApi} from '../types'
import {isClientOnline} from '../gateway/presence'

const TOOL_NAME = 'clawly_is_user_online'

const parameters: Record<string, unknown> = {
  type: 'object',
  properties: {
    host: {
      type: 'string',
      description: 'Presence host identifier (default: "openclaw-ios")',
    },
  },
}

export function registerIsUserOnlineTool(api: PluginApi) {
  api.registerTool({
    name: TOOL_NAME,
    description: "Check if the user's mobile device is currently online.",
    parameters,
    async execute(_toolCallId, params) {
      const host = typeof params.host === 'string' ? params.host : undefined
      const isOnline = await isClientOnline(host)
      return {content: [{type: 'text', text: JSON.stringify({isOnline})}]}
    },
  })

  api.logger.info(`tool: registered ${TOOL_NAME} agent tool`)
}
