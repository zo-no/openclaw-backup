/**
 * Echo command — `/clawly_echo <text>` replies directly without
 * invoking the LLM.
 */

import type {PluginApi} from '../types'

export function registerEchoCommand(api: PluginApi) {
  api.registerCommand({
    name: 'clawly_echo',
    description: 'Echo text back without invoking the LLM',
    acceptsArgs: true,
    handler: async (ctx) => {
      const text = ctx.args?.trim() || ''
      if (!text) return {text: 'Usage: /clawly_echo <message>'}
      return {text}
    },
  })

  api.logger.info('echo: registered /clawly_echo command')
}
