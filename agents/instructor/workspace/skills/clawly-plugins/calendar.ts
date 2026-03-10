/**
 * Calendar integration via Clawly backend.
 *
 * Gateway methods (external RPC):
 * - calendar.listCalendars — list available calendars
 * - calendar.listEvents    — list events in a time range
 * - calendar.createEvent   — create a new calendar event
 *
 * Agent tools (LLM-callable):
 * - calendar_list_calendars — list available calendars
 * - calendar_list_events    — list events in a time range
 * - calendar_create_event   — create a new calendar event
 */

import type {PluginApi} from './index'
import type {GatewayCfg, HandlerResult} from './gateway-fetch'
import {gatewayFetch, toToolResult} from './gateway-fetch'

// ── Handlers ──

async function handleListCalendars(
  cfg: GatewayCfg,
  params: Record<string, unknown>,
): Promise<HandlerResult> {
  const qs = typeof params.provider === 'string' ? `?provider=${params.provider}` : ''
  const res = await gatewayFetch(cfg, `/calendar/calendars${qs}`)
  const data = await res.json()
  if (!res.ok)
    return {
      ok: false,
      error: {code: data.error ?? 'error', message: data.message ?? res.statusText},
    }
  return {ok: true, data}
}

async function handleListEvents(
  cfg: GatewayCfg,
  params: Record<string, unknown>,
): Promise<HandlerResult> {
  const calendarId = typeof params.calendarId === 'string' ? params.calendarId : ''
  const start =
    typeof params.start === 'number'
      ? params.start
      : typeof params.start === 'string'
        ? Number(params.start)
        : 0
  const end =
    typeof params.end === 'number'
      ? params.end
      : typeof params.end === 'string'
        ? Number(params.end)
        : 0

  if (!calendarId || !start || !end)
    return {
      ok: false,
      error: {code: 'invalid_params', message: 'calendarId, start, and end are required'},
    }

  const qs = new URLSearchParams({calendar_id: calendarId, start: String(start), end: String(end)})
  if (typeof params.provider === 'string') qs.set('provider', params.provider)

  const res = await gatewayFetch(cfg, `/calendar/events?${qs.toString()}`)
  const data = await res.json()
  if (!res.ok)
    return {
      ok: false,
      error: {code: data.error ?? 'error', message: data.message ?? res.statusText},
    }
  return {ok: true, data}
}

async function handleCreateEvent(
  cfg: GatewayCfg,
  params: Record<string, unknown>,
): Promise<HandlerResult> {
  const calendarId = typeof params.calendarId === 'string' ? params.calendarId : ''
  const title = typeof params.title === 'string' ? params.title : ''
  const startTime = typeof params.startTime === 'number' ? params.startTime : 0
  const endTime = typeof params.endTime === 'number' ? params.endTime : 0

  if (!calendarId || !title || !startTime || !endTime)
    return {
      ok: false,
      error: {
        code: 'invalid_params',
        message: 'calendarId, title, startTime, and endTime are required',
      },
    }

  const res = await gatewayFetch(cfg, '/calendar/events', {
    method: 'POST',
    body: JSON.stringify({
      calendarId,
      title,
      startTime,
      endTime,
      description: typeof params.description === 'string' ? params.description : undefined,
      location: typeof params.location === 'string' ? params.location : undefined,
      participants: Array.isArray(params.participants) ? params.participants : undefined,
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

// ── Registration ──

export function registerCalendar(api: PluginApi, cfg: GatewayCfg) {
  // Gateway methods (external RPC)

  api.registerGatewayMethod('calendar.listCalendars', async ({params, respond}) => {
    try {
      const r = await handleListCalendars(cfg, params)
      r.ok ? respond(true, r.data) : respond(false, undefined, r.error)
    } catch (err) {
      respond(false, undefined, {
        code: 'error',
        message: err instanceof Error ? err.message : String(err),
      })
    }
  })

  api.registerGatewayMethod('calendar.listEvents', async ({params, respond}) => {
    try {
      const r = await handleListEvents(cfg, params)
      r.ok ? respond(true, r.data) : respond(false, undefined, r.error)
    } catch (err) {
      respond(false, undefined, {
        code: 'error',
        message: err instanceof Error ? err.message : String(err),
      })
    }
  })

  api.registerGatewayMethod('calendar.createEvent', async ({params, respond}) => {
    try {
      const r = await handleCreateEvent(cfg, params)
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
    name: 'calendar_list_calendars',
    description:
      'List available calendars for the connected account. ' +
      'If no calendar account is connected, the result will contain a CONNECTION_REQUIRED error.',
    parameters: {
      type: 'object',
      properties: {
        provider: {type: 'string', description: 'Calendar provider: google or microsoft'},
      },
    },
    async execute(_toolCallId, params) {
      try {
        return toToolResult(await handleListCalendars(cfg, params))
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
    name: 'calendar_list_events',
    description: 'List calendar events in a time range.',
    parameters: {
      type: 'object',
      required: ['calendarId', 'start', 'end'],
      properties: {
        calendarId: {type: 'string', description: 'Calendar ID (from calendar_list_calendars)'},
        start: {type: 'number', description: 'Start time as Unix timestamp (seconds)'},
        end: {type: 'number', description: 'End time as Unix timestamp (seconds)'},
        provider: {type: 'string', description: 'Calendar provider: google or microsoft'},
      },
    },
    async execute(_toolCallId, params) {
      try {
        return toToolResult(await handleListEvents(cfg, params))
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
    name: 'calendar_create_event',
    description: 'Create a new calendar event.',
    parameters: {
      type: 'object',
      required: ['calendarId', 'title', 'startTime', 'endTime'],
      properties: {
        calendarId: {type: 'string', description: 'Calendar ID (from calendar_list_calendars)'},
        title: {type: 'string', description: 'Event title'},
        startTime: {type: 'number', description: 'Start time as Unix timestamp (seconds)'},
        endTime: {type: 'number', description: 'End time as Unix timestamp (seconds)'},
        description: {type: 'string', description: 'Event description'},
        location: {type: 'string', description: 'Event location'},
        participants: {
          type: 'array',
          items: {
            type: 'object',
            properties: {name: {type: 'string'}, email: {type: 'string'}},
            required: ['email'],
          },
          description: 'Event participants',
        },
        provider: {type: 'string', description: 'Calendar provider: google or microsoft'},
      },
    },
    async execute(_toolCallId, params) {
      try {
        return toToolResult(await handleCreateEvent(cfg, params))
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
    'calendar: registered gateway methods (calendar.listCalendars, calendar.listEvents, calendar.createEvent) ' +
      'and agent tools (calendar_list_calendars, calendar_list_events, calendar_create_event)',
  )
}
