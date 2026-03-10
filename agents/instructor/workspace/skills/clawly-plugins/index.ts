/**
 * OpenClaw plugin: Clawly utility RPC methods (clawly.*), memory browser, and ClawHub CLI bridge.
 *
 * Gateway methods:
 * - clawly.file.getOutbound — read a persisted outbound file by original-path hash
 * - clawly.isOnline          — check if a mobile client is connected
 * - clawly.notification.setToken — register Expo push token for offline notifications
 * - clawly.notification.send    — send a push notification directly
 * - clawly.agent.send        — trigger agent turn with a message (+ optional push)
 * - clawly.agent.echo        — echo-wrapped agent message (bypasses LLM)
 * - clawly.version            — get the OpenClaw server version
 * - memory-browser.list      — list all .md files in the memory directory
 * - memory-browser.get       — return content of a single .md file
 * - clawhub2gateway.*        — ClawHub CLI RPC bridge (search/install/update/list/explore/inspect/star/unstar)
 *
 * Agent tools:
 * - clawly_is_user_online    — check if user's device is connected
 * - clawly_send_app_push     — send a push notification to user's device
 * - clawly_send_message      — send a message to user via main session agent (supports role: user|assistant)
 *
 * Commands:
 * - /clawly_echo          — echo text back without LLM
 *
 * Hooks:
 * - before_message_write — restores original /skill command in user messages (undoes gateway rewrite)
 * - tool_result_persist   — copies TTS audio to persistent outbound directory
 * - before_tool_call      — enforces delivery fields on cron.create
 * - agent_end             — sends push notification when client is offline
 * - gateway_start         — auto-approves device pairing for Clawly mobile clients (clientId: openclaw-ios)
 * - gateway_start         — registers auto-update cron job (0 3 * * *) for clawly-plugins
 */

import {registerAutoPair} from './auto-pair'
import {registerAutoUpdate} from './internal/hooks/auto-update'
import {registerCalendar} from './calendar'
import {registerCommands} from './command'
import {setupConfig} from './config-setup'
import {registerCronHook} from './cron-hook'
import {registerEmail} from './email'
import {registerGateway} from './gateway'
import {getGatewayConfig} from './gateway-fetch'
import {registerOutboundHook, registerOutboundHttpRoute, registerOutboundMethods} from './outbound'
import {registerSkillCommandRestore} from './skill-command-restore'
import {registerTools} from './tools'
import type {PluginApi} from './types'

export type {
  GatewayRequestHandler,
  PluginApi,
  PluginHookName,
  PluginLogger,
  PluginRuntime,
} from './types'

export default {
  id: 'clawly-plugins',
  name: 'Clawly Plugins',
  description: 'Clawly utility RPC methods (clawly.*).',
  register(api: PluginApi) {
    registerSkillCommandRestore(api)
    registerOutboundHook(api)
    registerOutboundMethods(api)
    registerOutboundHttpRoute(api)
    registerCommands(api)
    registerTools(api)
    registerCronHook(api)
    setupConfig(api)
    registerGateway(api)
    registerAutoPair(api)
    registerAutoUpdate(api)

    // Email & calendar (optional — requires skillGatewayBaseUrl + skillGatewayToken in config)
    const gw = getGatewayConfig(api)
    if (gw.baseUrl && gw.token) {
      registerEmail(api, gw)
      registerCalendar(api, gw)
    }

    api.logger.info(`Loaded ${api.id} plugin.`)
  },
}
