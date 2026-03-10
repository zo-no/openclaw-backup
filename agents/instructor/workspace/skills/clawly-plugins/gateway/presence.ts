/**
 * Online presence check — queries `system-presence` via the gateway CLI
 * and checks if the mobile client (`openclaw-ios`) is connected.
 *
 * Method: clawly.isOnline({ host? }) → { isOnline: boolean }
 */

import {$} from 'zx'

import type {PluginApi} from '../types'
import {stripCliLogs} from '../lib/stripCliLogs'

$.verbose = false

const DEFAULT_HOST = 'openclaw-ios'

interface PresenceEntry {
  host?: string
  reason?: string
}

/** Returns true if the presence entry indicates the client is actively connected. */
export function isOnlineEntry(entry: PresenceEntry | undefined): boolean {
  if (!entry) return false
  return entry.reason === 'foreground' || entry.reason === 'connect'
}

/**
 * Shells out to `openclaw gateway call system-presence` and checks
 * whether the given host has a non-"disconnect" entry.
 */
export async function isClientOnline(host = DEFAULT_HOST): Promise<boolean> {
  try {
    const result = await $`openclaw gateway call system-presence --json`
    const jsonStr = stripCliLogs(result.stdout)
    const entries: PresenceEntry[] = JSON.parse(jsonStr)
    const entry = entries.find((e) => e.host === host)
    return isOnlineEntry(entry)
  } catch {
    return false
  }
}

export function registerPresence(api: PluginApi) {
  api.registerGatewayMethod('clawly.isOnline', async ({params, respond}) => {
    const host = typeof params.host === 'string' ? params.host : DEFAULT_HOST
    const isOnline = await isClientOnline(host)
    respond(true, {isOnline})
  })

  api.logger.info('presence: registered clawly.isOnline method')
}
