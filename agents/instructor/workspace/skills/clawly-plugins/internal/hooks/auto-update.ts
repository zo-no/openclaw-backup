/**
 * Registers a cron job (0 3 * * *) on gateway_start that
 * checks user presence and auto-updates clawly-plugins when offline.
 */
import {$} from 'zx'

import type {PluginApi} from '../../types'

$.verbose = false

// ── Types ──────────────────────────────────────────────────────

interface CronJobEntry {
  id: string
  name: string
  description: string
  enabled: boolean
  schedule: {kind: 'cron'; expr: string; tz?: string} | {kind: string}
  sessionTarget: string
  wakeMode: string
  payload: {kind: string; message?: string}
  delivery: {mode: string}
}

interface JobConfig {
  description: string
  cron: string
  session: 'main' | 'isolated'
  wake: 'now' | 'next-heartbeat'
  deliver: boolean
  message: string
}

// ── Config ─────────────────────────────────────────────────────

const JOB_NAME = 'Clawly Plugins Auto-Update'

const JOB_CONFIG: JobConfig = {
  description: 'Auto-update clawly-plugins when user is offline',
  cron: '7 3,17 * * *',
  session: 'isolated',
  wake: 'now',
  deliver: false,
  message: [
    'Auto-update check for clawly-plugins.',
    '',
    'Steps:',
    '1. Call the clawly_is_user_online tool to check if the user is online.',
    '2. If the user IS online, stop — do nothing.',
    '3. If the user is NOT online, run this exact command in terminal:',
    `   openclaw gateway call clawly.plugins.update --json --params '${JSON.stringify({pluginId: 'clawly-plugins', npmPkgName: '@2en/clawly-plugins', strategy: 'force', restart: true})}'`,
    '',
    'Do not send any messages to the user. Just execute the steps silently.',
  ].join('\n'),
}

// ── Helpers ────────────────────────────────────────────────────

function configToArgs(config: JobConfig): string[] {
  const args = [
    '--description',
    config.description,
    '--cron',
    config.cron,
    '--session',
    config.session,
    '--wake',
    config.wake,
    '--message',
    config.message,
  ]
  if (!config.deliver) args.push('--no-deliver')
  return args
}

function needsUpdate(job: CronJobEntry, config: JobConfig): boolean {
  if (job.description !== config.description) return true
  if (job.schedule.kind !== 'cron' || (job.schedule as {expr: string}).expr !== config.cron)
    return true
  if (job.sessionTarget !== config.session) return true
  if (job.wakeMode !== config.wake) return true
  if (job.payload.message !== config.message) return true
  const wantMode = config.deliver ? 'announce' : 'none'
  if (job.delivery.mode !== wantMode) return true
  return false
}

async function findJob(): Promise<CronJobEntry | null> {
  try {
    const {stdout} = await $`openclaw cron list --json`
    const parsed = JSON.parse(stdout)
    const jobs: unknown[] = parsed?.jobs ?? parsed ?? []
    if (!Array.isArray(jobs)) return null
    return (jobs.find((j: any) => j.name === JOB_NAME) as CronJobEntry) ?? null
  } catch {
    return null
  }
}

// ── Registration ───────────────────────────────────────────────

export function registerAutoUpdate(api: PluginApi) {
  api.on('gateway_start', async () => {
    try {
      const existing = await findJob()

      if (existing) {
        if (!needsUpdate(existing, JOB_CONFIG)) {
          api.logger.info('auto-update: cron job up to date')
          return
        }
        await $`openclaw cron edit ${[existing.id, ...configToArgs(JOB_CONFIG)]}`
        api.logger.info('auto-update: updated cron job')
      } else {
        await $`openclaw cron add ${['--name', JOB_NAME, ...configToArgs(JOB_CONFIG)]}`
        api.logger.info('auto-update: registered cron job')
      }
    } catch (err) {
      api.logger.warn(`auto-update: failed to register cron job: ${String(err)}`)
    }
  })
}
