import {$} from 'zx'
import type {PluginApi} from '../types'
import {stripCliLogs} from '../lib/stripCliLogs'

$.verbose = false

export function registerPairing(api: PluginApi) {
  api.registerGatewayMethod('clawly.pairing.list', async ({params, respond}) => {
    const channel = typeof params.channel === 'string' ? params.channel.trim() : ''
    if (!channel) {
      respond(false, undefined, {code: 'invalid_params', message: 'channel is required'})
      return
    }
    try {
      const result = await $`openclaw pairing list ${channel} --json`
      const parsed = JSON.parse(stripCliLogs(result.stdout))
      respond(true, parsed)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      api.logger.error(`pairing.list: ${msg}`)
      respond(false, undefined, {code: 'cli_error', message: msg})
    }
  })
  api.registerGatewayMethod('clawly.pairing.approve', async ({params, respond}) => {
    const channel = typeof params.channel === 'string' ? params.channel.trim() : ''
    const code = typeof params.code === 'string' ? params.code.trim() : ''
    if (!channel || !code) {
      respond(false, undefined, {code: 'invalid_params', message: 'channel and code are required'})
      return
    }
    try {
      const result = await $`openclaw pairing approve ${channel} ${code}`
      respond(true, {ok: true, output: result.stdout.trim()})
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      api.logger.error(`pairing.approve: ${msg}`)
      respond(false, undefined, {code: 'cli_error', message: msg})
    }
  })

  api.logger.info('pairing: registered clawly.pairing.list + clawly.pairing.approve')
}
