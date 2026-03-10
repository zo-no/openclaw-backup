/**
 * before_tool_call hook for cron (action=add) — ensures delivery fields are
 * always set correctly, even when the LLM omits them.
 *
 * Forces: delivery.mode = "none" (agent uses clawly_send_message tool)
 * Appends: delivery instructions to payload.message
 * Patches: payload.kind "systemEvent" → "agentTurn"
 *
 * The cron tool name is "cron" (not "cron.create"). The LLM passes
 * { action: "add", job: { delivery, payload, ... } } — delivery and payload
 * live inside params.job (or at the top level for flat-params recovery).
 */

import type {PluginApi} from './index'

type UnknownRecord = Record<string, unknown>

function isRecord(v: unknown): v is UnknownRecord {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

const DELIVERY_SUFFIX = [
  '',
  '---',
  'DELIVERY INSTRUCTIONS (mandatory):',
  'When done, you MUST deliver your result to the user:',
  '1. Call the clawly_send_message tool with role="assistant" and a brief, natural summary of your result.',
].join('\n')

function patchJob(job: UnknownRecord): UnknownRecord {
  const patched: UnknownRecord = {...job}

  // Force delivery.mode = "none" — agent reports via tools explicitly
  patched.delivery = {mode: 'none'}

  // Append delivery instructions to payload.message
  if (isRecord(job.payload) && typeof job.payload.message === 'string') {
    patched.payload = {
      ...job.payload,
      message: job.payload.message + DELIVERY_SUFFIX,
    }
  }

  // Patch payload.kind: systemEvent → agentTurn
  if (isRecord(patched.payload) && (patched.payload as UnknownRecord).kind === 'systemEvent') {
    patched.payload = {...(patched.payload as UnknownRecord), kind: 'agentTurn'}
  }

  return patched
}

export function registerCronHook(api: PluginApi) {
  api.on('before_tool_call', (event: {toolName: string; params: UnknownRecord}) => {
    if (event.toolName !== 'cron') return
    if (event.params.action !== 'add') return

    const params: UnknownRecord = {}

    // Patch job object if present (normal path)
    if (isRecord(event.params.job)) {
      params.job = patchJob(event.params.job)
    } else {
      // Flat-params recovery: delivery/payload may be at the top level
      if ('delivery' in event.params || 'payload' in event.params) {
        const synthetic = {...event.params}
        delete synthetic.action
        Object.assign(params, patchJob(synthetic))
      }
    }

    if (Object.keys(params).length === 0) return

    return {params}
  })

  api.logger.info('hook: registered before_tool_call for cron add delivery enforcement')
}
