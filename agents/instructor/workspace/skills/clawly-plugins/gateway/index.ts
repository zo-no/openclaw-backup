import type {PluginApi} from '../types'
import {registerAgentSend} from './agent'
import {registerClawhub2gateway} from './clawhub2gateway'
import {registerConfigRepair} from './config-repair'
import {registerPairing} from './pairing'
import {registerMemoryBrowser} from './memory'
import {registerNotification} from './notification'
import {registerOfflinePush} from './offline-push'
import {registerPlugins} from './plugins'
import {registerPresence} from './presence'
import {registerVersion} from './version'

export function registerGateway(api: PluginApi) {
  registerPresence(api)
  registerNotification(api)
  registerAgentSend(api)
  registerMemoryBrowser(api)
  registerClawhub2gateway(api)
  registerPlugins(api)
  registerOfflinePush(api)
  registerConfigRepair(api)
  registerPairing(api)
  registerVersion(api)
}
