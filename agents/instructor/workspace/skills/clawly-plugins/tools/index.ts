import type {PluginApi} from '../types'
import {registerIsUserOnlineTool} from './clawly-is-user-online'
import {registerSendAppPushTool} from './clawly-send-app-push'
import {registerSendMessageTool} from './clawly-send-message'

export function registerTools(api: PluginApi) {
  registerIsUserOnlineTool(api)
  registerSendAppPushTool(api)
  registerSendMessageTool(api)
}
