/**
 * Email integration via Clawly backend.
 *
 * Gateway methods (external RPC):
 * - email.search       — search/list email messages
 * - email.read         — read a single email message
 * - email.send         — send an email
 * - email.getConnectUrl — get OAuth URL to connect an email account
 *
 * Agent tools (LLM-callable):
 * - email_search       — search/list email messages
 * - email_read         — read a single email message by ID
 * - email_send         — send an email
 * - email_connect      — get OAuth URL to connect an email account
 */

import type {PluginApi} from './index'
import type {GatewayCfg, HandlerResult} from './gateway-fetch'
import {gatewayFetch, toToolResult} from './gateway-fetch'

// ── Handlers ──

async function handleSearch(
  cfg: GatewayCfg,
  params: Record<string, unknown>,
): Promise<HandlerResult> {
  const qs = new URLSearchParams()
  if (typeof params.query === 'string') qs.set('query', params.query)
  if (typeof params.from === 'string') qs.set('from', params.from)
  if (typeof params.to === 'string') qs.set('to', params.to)
  if (typeof params.folder === 'string') qs.set('in', params.folder)
  if (typeof params.limit === 'number') qs.set('limit', String(params.limit))
  if (typeof params.provider === 'string') qs.set('provider', params.provider)

  const res = await gatewayFetch(cfg, `/email/messages?${qs.toString()}`)
  const data = await res.json()
  if (!res.ok)
    return {
      ok: false,
      error: {code: data.error ?? 'error', message: data.message ?? res.statusText},
    }
  return {ok: true, data}
}

async function handleRead(
  cfg: GatewayCfg,
  params: Record<string, unknown>,
): Promise<HandlerResult> {
  const id = typeof params.id === 'string' ? params.id : ''
  if (!id) return {ok: false, error: {code: 'invalid_params', message: 'id is required'}}

  const qs = typeof params.provider === 'string' ? `?provider=${params.provider}` : ''
  const res = await gatewayFetch(cfg, `/email/messages/${encodeURIComponent(id)}${qs}`)
  const data = await res.json()
  if (!res.ok)
    return {
      ok: false,
      error: {code: data.error ?? 'error', message: data.message ?? res.statusText},
    }
  return {ok: true, data}
}

async function handleSend(
  cfg: GatewayCfg,
  params: Record<string, unknown>,
): Promise<HandlerResult> {
  const to = Array.isArray(params.to)
    ? params.to
    : typeof params.to === 'string'
      ? [{email: params.to}]
      : []
  const subject = typeof params.subject === 'string' ? params.subject : ''
  const body = typeof params.body === 'string' ? params.body : ''

  if (!to.length || !subject || !body)
    return {
      ok: false,
      error: {code: 'invalid_params', message: 'to, subject, and body are required'},
    }

  const res = await gatewayFetch(cfg, '/email/messages/send', {
    method: 'POST',
    body: JSON.stringify({
      to,
      subject,
      body,
      replyToMessageId:
        typeof params.replyToMessageId === 'string' ? params.replyToMessageId : undefined,
      provider: typeof params.provider === 'string' ? params.provider : undefined,
    }),
  })
  const data = await res.json()
  if (!res.ok)
    return {
      ok: false,
      error: {code: data.error ?? 'error', message: data.message ?? res.statusText},
    }
  return {ok: true, data}
}

async function handleGetConnectUrl(
  cfg: GatewayCfg,
  params: Record<string, unknown>,
): Promise<HandlerResult> {
  const provider = typeof params.provider === 'string' ? params.provider : undefined
  const res = await gatewayFetch(cfg, '/connections/start', {
    method: 'POST',
    body: JSON.stringify({provider}),
  })
  const data = await res.json()
  if (!res.ok)
    return {
      ok: false,
      error: {code: data.error ?? 'error', message: data.message ?? res.statusText},
    }
  return {ok: true, data}
}

// ── Registration ──

export function registerEmail(api: PluginApi, cfg: GatewayCfg) {
  // Gateway methods (external RPC)

  api.registerGatewayMethod('email.search', async ({params, respond}) => {
    try {
      const r = await handleSearch(cfg, params)
      r.ok ? respond(true, r.data) : respond(false, undefined, r.error)
    } catch (err) {
      respond(false, undefined, {
        code: 'error',
        message: err instanceof Error ? err.message : String(err),
      })
    }
  })

  api.registerGatewayMethod('email.read', async ({params, respond}) => {
    try {
      const r = await handleRead(cfg, params)
      r.ok ? respond(true, r.data) : respond(false, undefined, r.error)
    } catch (err) {
      respond(false, undefined, {
        code: 'error',
        message: err instanceof Error ? err.message : String(err),
      })
    }
  })

  api.registerGatewayMethod('email.send', async ({params, respond}) => {
    try {
      const r = await handleSend(cfg, params)
      r.ok ? respond(true, r.data) : respond(false, undefined, r.error)
    } catch (err) {
      respond(false, undefined, {
        code: 'error',
        message: err instanceof Error ? err.message : String(err),
      })
    }
  })

  api.registerGatewayMethod('email.getConnectUrl', async ({params, respond}) => {
    try {
      const r = await handleGetConnectUrl(cfg, params)
      r.ok ? respond(true, r.data) : respond(false, undefined, r.error)
    } catch (err) {
      respond(false, undefined, {
        code: 'error',
        message: err instanceof Error ? err.message : String(err),
      })
    }
  })

  // Agent tools (LLM-callable)

  api.registerTool({
    name: 'email_search',
    description:
      'Search or list email messages. Returns a list of email messages matching the query. ' +
      'If no email account is connected, the result will contain a CONNECTION_REQUIRED error ' +
      'with available providers — use email_connect to get an OAuth URL.',
    parameters: {
      type: 'object',
      properties: {
        query: {type: 'string', description: 'Search query (e.g. "from:alice subject:meeting")'},
        from: {type: 'string', description: 'Filter by sender email'},
        to: {type: 'string', description: 'Filter by recipient email'},
        folder: {type: 'string', description: 'Folder name (e.g. INBOX, SENT)'},
        limit: {type: 'number', description: 'Max results (default 10)'},
        provider: {type: 'string', description: 'Email provider: google or microsoft'},
      },
    },
    async execute(_toolCallId, params) {
      try {
        return toToolResult(await handleSearch(cfg, params))
      } catch (err) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({error: err instanceof Error ? err.message : String(err)}),
            },
          ],
        }
      }
    },
  })

  api.registerTool({
    name: 'email_read',
    description: 'Read a single email message by ID. Returns full message content including body.',
    parameters: {
      type: 'object',
      required: ['id'],
      properties: {
        id: {type: 'string', description: 'Message ID'},
        provider: {type: 'string', description: 'Email provider: google or microsoft'},
      },
    },
    async execute(_toolCallId, params) {
      try {
        return toToolResult(await handleRead(cfg, params))
      } catch (err) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({error: err instanceof Error ? err.message : String(err)}),
            },
          ],
        }
      }
    },
  })

  api.registerTool({
    name: 'email_send',
    description: 'Send an email. Requires a connected email account.',
    parameters: {
      type: 'object',
      required: ['to', 'subject', 'body'],
      properties: {
        to: {
          oneOf: [
            {type: 'string', description: 'Recipient email address'},
            {
              type: 'array',
              items: {
                type: 'object',
                properties: {name: {type: 'string'}, email: {type: 'string'}},
                required: ['email'],
              },
            },
          ],
          description: 'Recipient(s) — single email string or array of {name?, email}',
        },
        subject: {type: 'string', description: 'Email subject'},
        body: {type: 'string', description: 'Email body (plain text or HTML)'},
        replyToMessageId: {type: 'string', description: 'Message ID to reply to'},
        provider: {type: 'string', description: 'Email provider: google or microsoft'},
      },
    },
    async execute(_toolCallId, params) {
      try {
        return toToolResult(await handleSend(cfg, params))
      } catch (err) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({error: err instanceof Error ? err.message : String(err)}),
            },
          ],
        }
      }
    },
  })

  api.registerTool({
    name: 'email_connect',
    description:
      'Get an OAuth URL to connect an email account (Gmail or Outlook). ' +
      'Returns an authorizeUrl that the user should open in a browser to authorize access. ' +
      'Use this when email operations return CONNECTION_REQUIRED.',
    parameters: {
      type: 'object',
      properties: {
        provider: {
          type: 'string',
          enum: ['google', 'microsoft'],
          description: 'Email provider to connect (google for Gmail, microsoft for Outlook)',
        },
      },
    },
    async execute(_toolCallId, params) {
      try {
        return toToolResult(await handleGetConnectUrl(cfg, params))
      } catch (err) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({error: err instanceof Error ? err.message : String(err)}),
            },
          ],
        }
      }
    },
  })

  api.logger.info(
    'email: registered gateway methods (email.search, email.read, email.send, email.getConnectUrl) ' +
      'and agent tools (email_search, email_read, email_send, email_connect)',
  )
}
