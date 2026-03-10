import type {PluginApi} from './index'

const AUTO_APPROVE_CLIENT_IDS = new Set(['openclaw-ios'])
const POLL_INTERVAL_MS = 3_000

type PendingRequest = {
  requestId: string
  deviceId: string
  clientId?: string
  displayName?: string
  platform?: string
}

type PairedDevice = {
  deviceId: string
  displayName?: string
  platform?: string
}

type DevicePairingList = {
  pending: PendingRequest[]
  paired: PairedDevice[]
}

export function registerAutoPair(api: PluginApi) {
  let timer: ReturnType<typeof setInterval> | null = null
  let sdk: {
    listDevicePairing: () => Promise<DevicePairingList>
    approveDevicePairing: (
      requestId: string,
    ) => Promise<{requestId: string; device: PairedDevice} | null>
  } | null = null

  api.on('gateway_start', async () => {
    try {
      sdk = await import('openclaw/plugin-sdk')
    } catch {
      api.logger.warn('auto-pair: openclaw/plugin-sdk not available, skipping')
      return
    }

    api.logger.info('auto-pair: started polling for pending pairing requests')

    timer = setInterval(async () => {
      if (!sdk) return
      try {
        const {pending} = await sdk.listDevicePairing()
        for (const req of pending) {
          if (req.clientId && AUTO_APPROVE_CLIENT_IDS.has(req.clientId)) {
            const result = await sdk.approveDevicePairing(req.requestId)
            if (result) {
              api.logger.info(
                `auto-pair: approved device=${result.device.deviceId} ` +
                  `name=${result.device.displayName ?? 'unknown'} ` +
                  `platform=${result.device.platform ?? 'unknown'}`,
              )
            }
          }
        }
      } catch (err) {
        api.logger.warn(`auto-pair: poll error: ${String(err)}`)
      }
    }, POLL_INTERVAL_MS)
  })

  api.on('gateway_stop', () => {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  })
}
