/**
 * TTS outbound persistence — copies ephemeral TTS audio to a persistent directory
 * so mobile can fetch it after the temp files are cleaned up.
 *
 * Hook:   tool_result_persist → copies TTS audioPath to ~/.openclaw/clawly/outbound/<hash>.<ext>
 * Method: clawly.file.getOutbound → reads outbound file by original-path hash
 */

import crypto from 'node:crypto'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import type {IncomingMessage, ServerResponse} from 'node:http'
import os from 'node:os'
import path from 'node:path'

import type {PluginApi} from './index'

const OUTBOUND_DIR = path.join(os.homedir(), '.openclaw', 'clawly', 'outbound')

function hashPath(filePath: string): string {
  return crypto.createHash('sha256').update(filePath).digest('hex')
}

function outboundFilePath(originalPath: string): string {
  const hash = hashPath(originalPath)
  const ext = path.extname(originalPath) // e.g. ".mp3"
  return path.join(OUTBOUND_DIR, `${hash}${ext}`)
}

function ensureOutboundDir(): void {
  fs.mkdirSync(OUTBOUND_DIR, {recursive: true})
}

async function fileExists(p: string): Promise<boolean> {
  try {
    await fsp.access(p)
    return true
  } catch {
    return false
  }
}

// ── Hook: tool_result_persist ───────────────────────────────────────

export function registerOutboundHook(api: PluginApi) {
  api.on(
    'tool_result_persist',
    (event: {toolName?: string; message?: {details?: {audioPath?: string}}}) => {
      if (event.toolName !== 'tts') return
      const audioPath = event.message?.details?.audioPath
      if (!audioPath) return

      try {
        const dest = outboundFilePath(audioPath)
        if (fs.existsSync(dest)) return // idempotent

        if (!fs.existsSync(audioPath)) {
          api.logger.warn(`outbound: source file missing, skipping copy: ${audioPath}`)
          return
        }

        ensureOutboundDir()
        fs.copyFileSync(audioPath, dest)
        api.logger.info(`outbound: persisted ${audioPath} → ${dest}`)
      } catch (err) {
        api.logger.error(
          `outbound: failed to persist ${audioPath}: ${err instanceof Error ? err.message : String(err)}`,
        )
      }
    },
  )
}

// ── Gateway method: clawly.file.getOutbound ─────────────────────────

export function registerOutboundMethods(api: PluginApi) {
  api.registerGatewayMethod('clawly.file.getOutbound', async ({params, respond}) => {
    const rawPath = typeof params.path === 'string' ? params.path.trim() : ''

    if (!rawPath) {
      respond(false, undefined, {code: 'invalid_params', message: 'path is required'})
      return
    }

    const dest = outboundFilePath(rawPath)

    if (!(await fileExists(dest))) {
      // Fallback: TTS writes directly to /tmp/openclaw/ and the tool_result_persist hook
      // only fires for agent tool calls, not tts.convert RPC calls. Read the source file
      // directly if it lives in the known-safe TTS temp directory.
      if (rawPath.startsWith('/tmp/openclaw/') && (await fileExists(rawPath))) {
        const buffer = await fsp.readFile(rawPath)
        api.logger.info(
          `clawly.file.getOutbound: served from source ${rawPath} (${buffer.length} bytes)`,
        )
        respond(true, {base64: buffer.toString('base64')})
        return
      }
      api.logger.warn(`outbound: file not found: ${rawPath} ${dest}`)
      respond(false, undefined, {code: 'not_found', message: 'outbound file not found'})
      return
    }

    const buffer = await fsp.readFile(dest)
    const base64 = buffer.toString('base64')

    api.logger.info(`clawly.file.getOutbound: served ${rawPath} (${buffer.length} bytes)`)
    respond(true, {base64})
  })
}

// ── HTTP route: GET /clawly/file/outbound?path=<original-path> ─────────────

const MIME: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.flac': 'audio/flac',
  '.webm': 'audio/webm',
}

function sendJson(res: ServerResponse, status: number, body: Record<string, unknown>) {
  res.writeHead(status, {'Content-Type': 'application/json'})
  res.end(JSON.stringify(body))
}

export function registerOutboundHttpRoute(api: PluginApi) {
  api.registerHttpRoute({
    path: '/clawly/file/outbound',
    handler: async (_req: IncomingMessage, res: ServerResponse) => {
      const url = new URL(_req.url ?? '/', 'http://localhost')
      const rawPath = url.searchParams.get('path')?.trim() ?? ''

      if (!rawPath) {
        sendJson(res, 400, {error: 'path query parameter is required'})
        return
      }

      const dest = outboundFilePath(rawPath)

      if (!(await fileExists(dest))) {
        api.logger.warn(`outbound http: file not found: ${rawPath}`)
        sendJson(res, 404, {error: 'outbound file not found'})
        return
      }

      const ext = path.extname(dest).toLowerCase()
      const contentType = MIME[ext] ?? 'application/octet-stream'
      const stat = await fsp.stat(dest)
      const total = stat.size
      const rangeHeader = _req.headers.range

      if (rangeHeader) {
        const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader)
        if (match) {
          const start = Number(match[1])
          const end = match[2] ? Number(match[2]) : total - 1
          const chunkSize = end - start + 1
          const stream = fs.createReadStream(dest, {start, end})

          res.writeHead(206, {
            'Content-Type': contentType,
            'Content-Range': `bytes ${start}-${end}/${total}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunkSize,
          })
          stream.pipe(res)
          api.logger.info(
            `outbound http: served ${rawPath} -> ${dest} range ${start}-${end}/${total}`,
          )
          return
        }
      }

      const buffer = await fsp.readFile(dest)
      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': total,
        'Accept-Ranges': 'bytes',
      })
      res.end(buffer)

      api.logger.info(`outbound http: served ${rawPath} -> ${dest} (${total} bytes)`)
    },
  })
}
