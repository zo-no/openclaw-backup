import type {PluginApi} from '../types'
import {registerEchoCommand} from './clawly_echo'

export function registerCommands(api: PluginApi) {
  registerEchoCommand(api)
}
