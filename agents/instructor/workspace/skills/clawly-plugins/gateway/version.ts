/**
 * OpenClaw version check — runs `openclaw --version` and returns the result.
 *
 * Method: clawly.version({}) → { version: string }
 */

import type {PluginApi} from '../types'

export function registerVersion(api: PluginApi) {
  api.registerGatewayMethod('clawly.version', async ({respond}) => {
    // Fast path: read from config (no subprocess needed)
    const cached = api.config?.meta?.lastTouchedVersion
    if (cached) {
      respond(true, {version: cached})
      return
    }

    // Fallback: exec openclaw --version
    const run = api.runtime.system?.runCommandWithTimeout
    if (!run) {
      respond(false, undefined, {
        code: 'no_runtime',
        message: 'runCommandWithTimeout not available',
      })
      return
    }

    try {
      const result = await run(['openclaw', '--version'], {timeoutMs: 5000})
      if (result.code !== 0) {
        const message = result.killed
          ? `Process killed${result.signal ? ` by ${result.signal}` : ''}`
          : `Exited with code ${result.code}`
        respond(false, undefined, {code: 'non_zero_exit', message})
        return
      }
      const raw = (result.stdout + result.stderr).trim()
      // openclaw --version typically outputs something like "openclaw/2026.2.24 ..."
      // Extract just the version portion
      const match = raw.match(/(\d{4}\.\d+\.\d+)/)
      const version = match ? match[1] : raw
      respond(true, {version})
    } catch (err) {
      respond(false, undefined, {
        code: 'exec_failed',
        message: err instanceof Error ? err.message : 'Failed to get version',
      })
    }
  })

  api.logger.info('version: registered clawly.version method')
}
