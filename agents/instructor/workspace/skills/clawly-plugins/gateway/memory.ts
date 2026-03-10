/**
 * Memory & workspace browser — expose workspace .md files as Gateway RPC methods.
 *
 * Gateway methods:
 * - memory-browser.list — list .md files in memory directory (may be shadowed by built-in)
 * - memory-browser.get — read a .md file from memory directory (may be shadowed by built-in)
 * - clawly.workspace.list — list root-level .md files in workspace directory
 * - clawly.workspace.get — read a .md file from workspace root
 */

import fsSync from 'node:fs'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import type {PluginApi} from '../types'

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v))
}

function configString(
  cfg: Record<string, unknown>,
  key: string,
  fallback?: string,
): string | undefined {
  const v = cfg[key]
  if (typeof v === 'string' && v.trim()) return v.trim()
  return fallback
}

function readString(params: Record<string, unknown>, key: string): string | undefined {
  const v = params[key]
  if (typeof v !== 'string') return undefined
  const t = v.trim()
  return t ? t : undefined
}

function coercePluginConfig(api: PluginApi): Record<string, unknown> {
  return isRecord(api.pluginConfig) ? api.pluginConfig : {}
}

function resolveStateDir(api: PluginApi): string {
  return api.runtime.state?.resolveStateDir?.(process.env) ?? process.env.OPENCLAW_STATE_DIR ?? ''
}

/** Read agents list from openclaw.json (cached). */
let _cachedAgentsList:
  | Array<{id?: string; default?: boolean; workspace?: string}>
  | null
  | undefined
function readAgentsList(
  api: PluginApi,
): Array<{id?: string; default?: boolean; workspace?: string}> | null {
  if (_cachedAgentsList !== undefined) return _cachedAgentsList
  try {
    const stateDir = resolveStateDir(api)
    if (!stateDir) {
      _cachedAgentsList = null
      return null
    }
    const raw = fsSync.readFileSync(path.join(stateDir, 'openclaw.json'), 'utf-8')
    const config = JSON.parse(raw)
    const agents = config?.agents?.list
    if (!Array.isArray(agents)) {
      _cachedAgentsList = null
      return null
    }
    _cachedAgentsList = agents
    return agents
  } catch {
    _cachedAgentsList = null
    return null
  }
}

/** Read workspace path for a specific agent (by id) or the default agent. */
function readAgentWorkspace(api: PluginApi, agentId?: string): string | null {
  const agents = readAgentsList(api)
  if (!agents) return null
  let agent: (typeof agents)[number] | undefined
  if (agentId) {
    agent = agents.find((a) => a.id === agentId)
    if (!agent) return null
  }
  if (!agent) {
    agent = agents.find((a) => a.default) ?? agents[0]
  }
  return typeof agent?.workspace === 'string' ? agent.workspace : null
}

/** Resolve the workspace root directory (without /memory suffix). */
function resolveWorkspaceRoot(api: PluginApi, profile?: string): string {
  const cfg = coercePluginConfig(api)
  const configPath = configString(cfg, 'memoryDir')
  if (configPath) return path.dirname(configPath) // strip /memory if configured

  // If profile is an agent id, look up that agent's workspace directly
  if (profile && profile !== 'main') {
    const agentWs = readAgentWorkspace(api, profile)
    if (agentWs) return agentWs
  }

  const stateDir = resolveStateDir(api)
  const baseDir =
    process.env.OPENCLAW_WORKSPACE ??
    readAgentWorkspace(api) ??
    (stateDir
      ? path.join(stateDir, 'workspace')
      : path.join(os.homedir(), '.openclaw', 'workspace'))
  if (profile && profile !== 'main') {
    // Fallback: append profile suffix when agent not found in config
    const parentDir = path.dirname(baseDir)
    const baseName = path.basename(baseDir)
    return path.join(parentDir, `${baseName}-${profile}`)
  }
  return baseDir
}

/** Resolve the memory directory path. Memory lives under workspace (agents.defaults.workspace). */
function resolveMemoryDir(api: PluginApi, profile?: string): string {
  return path.join(resolveWorkspaceRoot(api, profile), 'memory')
}

/** Check that a relative path is safe (no directory traversal). */
function isSafeRelativePath(relativePath: string): boolean {
  if (!relativePath || relativePath.startsWith('/') || relativePath.includes('\\')) {
    return false
  }
  const normalized = path.normalize(relativePath)
  if (normalized.startsWith('..') || normalized.includes('..')) {
    return false
  }
  return true
}

/** Recursively collect all .md file paths under dir, relative to baseDir. */
async function collectMdFiles(dir: string, baseDir: string, acc: string[] = []): Promise<string[]> {
  let entries: fs.Dirent[]
  try {
    entries = await fs.readdir(dir, {withFileTypes: true})
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return acc
    throw err
  }

  for (const e of entries) {
    const full = path.join(dir, e.name)
    const rel = path.relative(baseDir, full)

    if (e.isDirectory()) {
      await collectMdFiles(full, baseDir, acc)
    } else if (e.isFile() && e.name.toLowerCase().endsWith('.md')) {
      acc.push(rel)
    }
  }
  return acc
}

/** List only root-level .md files in a directory (non-recursive). */
async function listRootMdFiles(dir: string): Promise<string[]> {
  let entries: fs.Dirent[]
  try {
    entries = await fs.readdir(dir, {withFileTypes: true})
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw err
  }
  return entries
    .filter((e) => e.isFile() && e.name.toLowerCase().endsWith('.md'))
    .map((e) => e.name)
    .sort()
}

/** Validate path and read a .md file, responding via the RPC respond callback. */
async function readMdFile(
  dir: string,
  relativePath: string | undefined,
  api: PluginApi,
  respond: (ok: boolean, payload?: unknown, error?: {code: string; message: string}) => void,
) {
  if (!relativePath) {
    respond(false, undefined, {
      code: 'invalid_params',
      message: 'path (relative path to .md file) is required',
    })
    return
  }
  if (!isSafeRelativePath(relativePath)) {
    respond(false, undefined, {
      code: 'invalid_params',
      message: 'path must be a safe relative path (no directory traversal)',
    })
    return
  }
  if (!relativePath.toLowerCase().endsWith('.md')) {
    respond(false, undefined, {
      code: 'invalid_params',
      message: 'path must point to a .md file',
    })
    return
  }

  const fullPath = path.join(dir, path.normalize(relativePath))
  const realBase = await fs.realpath(dir).catch(() => dir)
  const realResolved = await fs.realpath(fullPath).catch(() => null)

  if (!realResolved) {
    respond(false, undefined, {code: 'not_found', message: 'file not found'})
    return
  }
  const rel = path.relative(realBase, realResolved)
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    respond(false, undefined, {
      code: 'not_found',
      message: 'file not found or outside allowed directory',
    })
    return
  }

  try {
    const content = await fs.readFile(fullPath, 'utf-8')
    respond(true, {path: relativePath, content})
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code
    if (code === 'ENOENT') {
      respond(false, undefined, {code: 'not_found', message: 'file not found'})
      return
    }
    api.logger.error(`readMdFile failed: ${err instanceof Error ? err.message : String(err)}`)
    respond(false, undefined, {
      code: 'error',
      message: err instanceof Error ? err.message : String(err),
    })
  }
}

export function registerMemoryBrowser(api: PluginApi) {
  const memoryDir = resolveMemoryDir(api)
  const wsRoot = resolveWorkspaceRoot(api)
  api.logger.info(`memory-browser: memory=${memoryDir} workspace=${wsRoot}`)

  // -----------------------------
  // memory-browser.list (may be shadowed by built-in)
  // -----------------------------
  api.registerGatewayMethod('memory-browser.list', async ({params, respond}) => {
    try {
      const profile = readString(params, 'profile')
      const dir = profile ? resolveMemoryDir(api, profile) : memoryDir
      const files = await collectMdFiles(dir, dir)
      files.sort()
      api.logger.info(`memory-browser.list: ${files.length} files found`)
      respond(true, {files})
    } catch (err) {
      api.logger.error(
        `memory-browser.list failed: ${err instanceof Error ? err.message : String(err)}`,
      )
      respond(false, undefined, {
        code: 'error',
        message: err instanceof Error ? err.message : String(err),
      })
    }
  })

  // -----------------------------
  // memory-browser.get (may be shadowed by built-in)
  // -----------------------------
  api.registerGatewayMethod('memory-browser.get', async ({params, respond}) => {
    const profile = readString(params, 'profile')
    const dir = profile ? resolveMemoryDir(api, profile) : memoryDir
    await readMdFile(dir, readString(params, 'path'), api, respond)
  })

  // -----------------------------
  // clawly.workspace.list — workspace root .md files (not shadowed)
  // -----------------------------
  api.registerGatewayMethod('clawly.workspace.list', async ({params, respond}) => {
    try {
      const profile = readString(params, 'profile')
      const root = resolveWorkspaceRoot(api, profile)
      const files = await listRootMdFiles(root)
      api.logger.info(`clawly.workspace.list: ${files.length} files in ${root}`)
      respond(true, {files})
    } catch (err) {
      api.logger.error(
        `clawly.workspace.list failed: ${err instanceof Error ? err.message : String(err)}`,
      )
      respond(false, undefined, {
        code: 'error',
        message: err instanceof Error ? err.message : String(err),
      })
    }
  })

  // -----------------------------
  // clawly.workspace.get — read a single .md file from workspace root
  // -----------------------------
  api.registerGatewayMethod('clawly.workspace.get', async ({params, respond}) => {
    const profile = readString(params, 'profile')
    const root = resolveWorkspaceRoot(api, profile)
    await readMdFile(root, readString(params, 'path'), api, respond)
  })

  api.logger.info('memory-browser: registered')
}
