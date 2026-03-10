/**
 * Plugin version check and update management.
 *
 * Methods:
 * - clawly.plugins.version({ pluginId, npmPkgName }) → VersionResult
 * - clawly.plugins.update({ pluginId, npmPkgName, strategy, targetVersion?, restart? }) → UpdateResult
 */

import fs from 'node:fs'
import path from 'node:path'
import {$} from 'zx'

import type {PluginApi} from '../types'
import {LruCache} from '../lib/lruCache'
import {isUpdateAvailable} from '../lib/semver'
import {stripCliLogs} from '../lib/stripCliLogs'

$.verbose = false

const PLUGIN_SENTINEL = 'openclaw.plugin.json'

interface NpmViewCache {
  version: string
  versions: string[]
}

const npmCache = new LruCache<NpmViewCache>({maxSize: 5, ttlMs: 5 * 60 * 1000})

function resolveStateDir(api: PluginApi): string {
  return api.runtime.state?.resolveStateDir?.(process.env) ?? process.env.OPENCLAW_STATE_DIR ?? ''
}

function readExtensionVersion(stateDir: string, pluginId: string): string | null {
  try {
    const pkgPath = path.join(stateDir, 'extensions', pluginId, 'package.json')
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'))
    return typeof pkg.version === 'string' ? pkg.version : null
  } catch {
    return null
  }
}

async function fetchNpmView(npmPkgName: string): Promise<NpmViewCache | null> {
  const cached = npmCache.get(npmPkgName)
  if (cached) return cached

  try {
    const result = await $`npm view ${npmPkgName} --json`
    const parsed = JSON.parse(stripCliLogs(result.stdout))
    const entry: NpmViewCache = {
      version: typeof parsed.version === 'string' ? parsed.version : '',
      versions: Array.isArray(parsed.versions) ? parsed.versions : [],
    }
    npmCache.set(npmPkgName, entry)
    return entry
  } catch {
    return null
  }
}

/**
 * Back up plugin dir before an install/update operation, verify the sentinel
 * file exists after, and rollback from backup on failure.  Prevents the
 * "deleted plugin dir with no recovery" scenario seen in failed auto-updates.
 */
async function withPluginBackup<T>(
  api: PluginApi,
  pluginId: string,
  operation: () => Promise<T>,
): Promise<T> {
  const stateDir = resolveStateDir(api)
  if (!stateDir) return operation()

  const extensionDir = path.join(stateDir, 'extensions', pluginId)
  const backupZip = `${extensionDir}.update-backup.zip`

  // Back up only if there's a valid existing installation.
  // If backup fails, abort — a working plugin is more valuable than a risky update.
  const hasExisting = fs.existsSync(path.join(extensionDir, PLUGIN_SENTINEL))
  if (hasExisting) {
    try {
      if (fs.existsSync(backupZip)) fs.unlinkSync(backupZip)
      const extDir = path.join(stateDir, 'extensions')
      await $({cwd: extDir})`zip -rqy ${backupZip} ${pluginId}`
      api.logger.info(`plugins: backed up ${pluginId}`)
    } catch (err) {
      if (fs.existsSync(backupZip)) fs.unlinkSync(backupZip)
      throw new Error(
        `plugin backup failed, aborting update: ${err instanceof Error ? err.message : String(err)}`,
      )
    }
  }

  try {
    const result = await operation()

    // Verify sentinel exists after operation
    if (!fs.existsSync(path.join(extensionDir, PLUGIN_SENTINEL))) {
      // Clean up partial install if no backup exists (first-time install failure)
      if (!hasExisting && fs.existsSync(extensionDir)) {
        await $`rm -rf ${extensionDir}`.catch(() => {})
      }
      throw new Error(`plugin files missing after operation (${PLUGIN_SENTINEL} not found)`)
    }

    // Clean backup on success
    if (fs.existsSync(backupZip)) fs.unlinkSync(backupZip)

    return result
  } catch (err) {
    if (fs.existsSync(backupZip)) {
      api.logger.warn(`plugins: rolling back ${pluginId} from backup`)
      try {
        if (fs.existsSync(extensionDir)) await $`rm -rf ${extensionDir}`
        await $`unzip -qo ${backupZip} -d ${path.join(stateDir, 'extensions')}`
        fs.unlinkSync(backupZip)
        api.logger.info(`plugins: rollback complete`)
      } catch (rollbackErr) {
        api.logger.error(
          `plugins: rollback failed — ${rollbackErr instanceof Error ? rollbackErr.message : String(rollbackErr)}`,
        )
      }
    }
    throw err
  }
}

export function registerPlugins(api: PluginApi) {
  // ── clawly.plugins.version ──────────────────────────────────────

  api.registerGatewayMethod('clawly.plugins.version', async ({params, respond}) => {
    const pluginId = typeof params.pluginId === 'string' ? params.pluginId.trim() : ''
    const npmPkgName = typeof params.npmPkgName === 'string' ? params.npmPkgName.trim() : ''

    if (!pluginId || !npmPkgName) {
      respond(false, undefined, {
        code: 'invalid_params',
        message: 'pluginId and npmPkgName are required',
      })
      return
    }

    const stateDir = resolveStateDir(api)
    api.logger.info(`plugins.version: checking ${pluginId} (${npmPkgName})`)
    let latestNpmVersion: string | null = null
    let allNpmVersions: string[] = []
    let updateAvailable = false
    const errors: string[] = []

    // Step 1: Read installed version from extensions/<id>/package.json
    const npmPackageVersion = stateDir ? readExtensionVersion(stateDir, pluginId) : null
    api.logger.info(`plugins.version: installed version = ${npmPackageVersion ?? 'not found'}`)

    // Step 2: Fetch npm registry info
    try {
      const npm = await fetchNpmView(npmPkgName)
      if (npm) {
        latestNpmVersion = npm.version
        allNpmVersions = npm.versions
        api.logger.info(
          `plugins.version: npm registry latest=${latestNpmVersion}, ${allNpmVersions.length} versions available`,
        )
      } else {
        api.logger.warn(`plugins.version: npm view returned null for ${npmPkgName}`)
      }
    } catch (err) {
      errors.push(`npm view: ${err instanceof Error ? err.message : String(err)}`)
      api.logger.error(`plugins.version: npm view failed — ${errors[errors.length - 1]}`)
    }

    // Step 3: Compute update availability
    if (npmPackageVersion && latestNpmVersion) {
      updateAvailable = isUpdateAvailable(npmPackageVersion, latestNpmVersion)
    }

    api.logger.info(
      `plugins.version: result current=${npmPackageVersion} latest=${latestNpmVersion} updateAvailable=${updateAvailable}`,
    )

    respond(true, {
      pluginVersion: npmPackageVersion,
      npmPackageVersion,
      latestNpmVersion,
      allNpmVersions,
      updateAvailable,
      ...(errors.length ? {error: errors.join('; ')} : {}),
    })
  })

  // ── clawly.plugins.update ──────────────────────────────────────

  api.registerGatewayMethod('clawly.plugins.update', async ({params, respond}) => {
    const pluginId = typeof params.pluginId === 'string' ? params.pluginId.trim() : ''
    const npmPkgName = typeof params.npmPkgName === 'string' ? params.npmPkgName.trim() : ''
    const strategy = typeof params.strategy === 'string' ? params.strategy.trim() : ''
    const targetVersion =
      typeof params.targetVersion === 'string' ? params.targetVersion.trim() : undefined
    const restart = params.restart === true

    if (!pluginId || !npmPkgName || !strategy) {
      respond(false, undefined, {
        code: 'invalid_params',
        message: 'pluginId, npmPkgName, and strategy are required',
      })
      return
    }

    if (!['force', 'update', 'install'].includes(strategy)) {
      respond(false, undefined, {
        code: 'invalid_params',
        message: `invalid strategy: ${strategy}`,
      })
      return
    }

    const installTarget = targetVersion ? `${npmPkgName}@${targetVersion}` : npmPkgName

    try {
      let output = ''

      if (strategy === 'force') {
        const stateDir = resolveStateDir(api)
        if (!stateDir) throw new Error('cannot resolve openclaw state dir')

        const configPath = path.join(stateDir, 'openclaw.json')

        // 1. Save current plugins.entries.<id> config (preserve user settings)
        let savedEntry: Record<string, unknown> = {enabled: true}
        try {
          const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'))
          const entry = config?.plugins?.entries?.[pluginId]
          if (entry && typeof entry === 'object') {
            savedEntry = entry as Record<string, unknown>
          }
        } catch {
          // config unreadable — use default
        }
        api.logger.info(`plugins: force — saved entry config for ${pluginId}`)

        // 2. Delete plugins.entries.<id> from config so install starts clean
        try {
          const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'))
          if (config?.plugins?.entries?.[pluginId]) {
            delete config.plugins.entries[pluginId]
            fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n')
          }
        } catch {
          // ignore
        }

        // 3-4. Back up existing dir, remove, install — rollback on failure
        try {
          output = await withPluginBackup(api, pluginId, async () => {
            const extensionDir = path.join(stateDir, 'extensions', pluginId)
            if (fs.existsSync(extensionDir)) {
              api.logger.info(`plugins: force — removing ${extensionDir}`)
              await $`rm -rf ${extensionDir}`
            }

            api.logger.info(`plugins: force — installing ${installTarget}`)
            const result = await $`openclaw plugins install ${installTarget}`
            return result.stdout.trim()
          })
        } finally {
          // 5. Always restore config entry (both on success and after rollback)
          try {
            const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'))
            if (!config.plugins) config.plugins = {}
            if (!config.plugins.entries) config.plugins.entries = {}
            config.plugins.entries[pluginId] = {
              ...config.plugins.entries[pluginId],
              ...savedEntry,
            }
            fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n')
            api.logger.info(`plugins: force — restored entry config for ${pluginId}`)
          } catch (err) {
            api.logger.warn(
              `plugins: force — failed to restore entry config: ${err instanceof Error ? err.message : String(err)}`,
            )
          }
        }
      } else if (strategy === 'update') {
        output = await withPluginBackup(api, pluginId, async () => {
          const result = await $`openclaw plugins update ${pluginId}`
          return result.stdout.trim()
        })
      } else {
        // install
        output = await withPluginBackup(api, pluginId, async () => {
          const result = await $`openclaw plugins install ${installTarget}`
          return result.stdout.trim()
        })
      }

      // Invalidate npm cache for this package
      npmCache.delete(npmPkgName)

      let restarted = false
      if (restart) {
        try {
          await $`openclaw gateway restart`
          restarted = true
        } catch (err) {
          api.logger.warn(
            `plugins: gateway restart failed — ${err instanceof Error ? err.message : String(err)}`,
          )
        }
      }

      respond(true, {ok: true, strategy, output, restarted})
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      api.logger.error(`plugins: update failed — ${msg}`)
      respond(false, {ok: false, strategy, error: msg})
    }
  })

  api.logger.info('plugins: registered clawly.plugins.version + clawly.plugins.update')
}
