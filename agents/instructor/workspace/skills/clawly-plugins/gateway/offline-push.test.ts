import {beforeEach, describe, expect, mock, test} from 'bun:test'
import type {PluginApi} from '../types'
import {
  getLastAssistantPreview,
  getLastAssistantText,
  registerOfflinePush,
  shouldSkipPushForMessage,
} from './offline-push'

// ── Mocks ────────────────────────────────────────────────────────

let mockOnline = false
let mockPushSent = true
let lastPushOpts: {
  body: string
  title?: string
  agentId?: string
  data?: Record<string, unknown>
} | null = null
let lastPushExtras: Record<string, unknown> | undefined = undefined

mock.module('./presence', () => ({
  isClientOnline: async () => mockOnline,
}))

mock.module('./notification', () => ({
  sendPushNotification: async (
    opts: {body: string; title?: string; agentId?: string; data?: Record<string, unknown>},
    _api: PluginApi,
    extras?: Record<string, unknown>,
  ) => {
    lastPushOpts = opts
    lastPushExtras = extras
    return mockPushSent
  },
}))

// ── Helpers ──────────────────────────────────────────────────────

type Handler = (event: Record<string, unknown>, ctx?: Record<string, unknown>) => Promise<void>

function createMockApi(): {
  api: PluginApi
  logs: {level: string; msg: string}[]
  handlers: Map<string, Handler>
} {
  const logs: {level: string; msg: string}[] = []
  const handlers = new Map<string, Handler>()
  const api = {
    id: 'test',
    name: 'test',
    logger: {
      info: (msg: string) => logs.push({level: 'info', msg}),
      warn: (msg: string) => logs.push({level: 'warn', msg}),
      error: (msg: string) => logs.push({level: 'error', msg}),
    },
    on: (hookName: string, handler: (...args: any[]) => any) => {
      handlers.set(hookName, handler as any)
    },
  } as unknown as PluginApi
  return {api, logs, handlers}
}

// ── Tests ────────────────────────────────────────────────────────

beforeEach(() => {
  mockOnline = false
  mockPushSent = true
  lastPushOpts = null
  lastPushExtras = undefined
})

describe('offline-push', () => {
  test('sends push when client is offline', async () => {
    const {api, logs, handlers} = createMockApi()
    registerOfflinePush(api)

    const handler = handlers.get('agent_end')!
    await handler({}, {sessionKey: 'agent:clawly:main'})

    expect(logs).toContainEqual({
      level: 'info',
      msg: expect.stringContaining('notified (session=agent:clawly:main)'),
    })
  })

  test('skips push when client is online', async () => {
    mockOnline = true
    const {api, logs, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!({}, {sessionKey: 'agent:clawly:main'})

    expect(logs.filter((l) => l.msg.includes('notified'))).toHaveLength(0)
    expect(logs.filter((l) => l.msg.includes('skipped'))).toHaveLength(0)
  })

  test('sends push for consecutive calls on same session', async () => {
    const {api, logs, handlers} = createMockApi()
    registerOfflinePush(api)

    const handler = handlers.get('agent_end')!

    await handler({}, {sessionKey: 'agent:clawly:main'})
    await handler({}, {sessionKey: 'agent:clawly:main'})

    expect(logs.filter((l) => l.msg.includes('notified'))).toHaveLength(2)
  })

  test('skips push for non-main session (e.g. telegram)', async () => {
    const {api, logs, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!({}, {sessionKey: 'agent:clawly:telegram:12345'})

    expect(logs).toContainEqual({
      level: 'info',
      msg: expect.stringContaining('skipped (non-main session: agent:clawly:telegram:12345)'),
    })
    expect(logs.filter((l) => l.msg.includes('notified'))).toHaveLength(0)
  })

  test('sends push when ctx is missing', async () => {
    const {api, logs, handlers} = createMockApi()
    registerOfflinePush(api)

    const handler = handlers.get('agent_end')!
    await handler({})

    expect(logs).toContainEqual({
      level: 'info',
      msg: expect.stringContaining('notified (session=unknown)'),
    })
  })

  test('passes agentId from ctx to sendPushNotification', async () => {
    const {api, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!({}, {sessionKey: 'agent:clawly:main', agentId: 'luna'})

    expect(lastPushOpts?.agentId).toBe('luna')
  })

  test('does not pass title — delegates to sendPushNotification', async () => {
    const {api, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!({}, {sessionKey: 'agent:clawly:main'})

    expect(lastPushOpts?.title).toBeUndefined()
  })

  test('body shows assistant message preview when messages are present', async () => {
    const {api, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!(
      {
        messages: [
          {role: 'user', content: 'Hello'},
          {role: 'assistant', content: 'Hi there! How can I help you today?'},
        ],
      },
      {sessionKey: 'agent:clawly:main'},
    )

    expect(lastPushOpts?.body).toBe('Hi there! How can I help you today?')
  })

  test('body falls back when no messages', async () => {
    const {api, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!({}, {sessionKey: 'agent:clawly:main'})

    expect(lastPushOpts?.body).toBe('Your response is ready')
  })

  test('body falls back when messages has no assistant role', async () => {
    const {api, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!(
      {messages: [{role: 'user', content: 'Hello'}]},
      {sessionKey: 'agent:clawly:main'},
    )

    expect(lastPushOpts?.body).toBe('Your response is ready')
  })
})

// ── getLastAssistantText / getLastAssistantPreview unit tests ────

describe('getLastAssistantText', () => {
  test('returns null for non-array input', () => {
    expect(getLastAssistantText(undefined)).toBeNull()
    expect(getLastAssistantText(null)).toBeNull()
    expect(getLastAssistantText('string')).toBeNull()
  })

  test('extracts string content from last assistant message', () => {
    const messages = [
      {role: 'user', content: 'Hi'},
      {role: 'assistant', content: 'First reply'},
      {role: 'user', content: 'Another question'},
      {role: 'assistant', content: 'Second reply'},
    ]
    expect(getLastAssistantText(messages)).toBe('Second reply')
  })

  test('handles array content with text parts', () => {
    const messages = [
      {
        role: 'assistant',
        content: [
          {type: 'text', text: 'Hello '},
          {type: 'text', text: 'world!'},
        ],
      },
    ]
    expect(getLastAssistantText(messages)).toBe('Hello world!')
  })

  test('collapses newlines into spaces', () => {
    const messages = [{role: 'assistant', content: 'Line one\n\nLine two\nLine three'}]
    expect(getLastAssistantText(messages)).toBe('Line one Line two Line three')
  })

  test('returns empty string for last assistant with empty content', () => {
    const messages = [
      {role: 'assistant', content: 'Good reply'},
      {role: 'assistant', content: ''},
    ]
    expect(getLastAssistantText(messages)).toBe('')
  })

  test('returns null when no assistant messages exist', () => {
    const messages = [{role: 'user', content: 'Hello'}]
    expect(getLastAssistantText(messages)).toBeNull()
  })
})

describe('getLastAssistantPreview', () => {
  test('truncates long messages with ellipsis', () => {
    const longText = 'a'.repeat(200)
    const messages = [{role: 'assistant', content: longText}]
    const result = getLastAssistantPreview(messages, 140)!
    expect(result.length).toBe(141) // 140 chars + "…"
    expect(result.endsWith('…')).toBe(true)
  })

  test('returns short messages untruncated', () => {
    const messages = [{role: 'assistant', content: 'Short reply'}]
    expect(getLastAssistantPreview(messages, 140)).toBe('Short reply')
  })

  test('returns null when no assistant messages', () => {
    expect(getLastAssistantPreview([])).toBeNull()
  })
})

// ── Push-filter tests ───────────────────────────────────────────

describe('shouldSkipPushForMessage', () => {
  test('skips empty assistant text', () => {
    expect(shouldSkipPushForMessage('')).toBe('empty assistant')
    expect(shouldSkipPushForMessage('   ')).toBe('empty assistant')
    expect(shouldSkipPushForMessage('\n\n')).toBe('empty assistant')
  })

  test('skips NO_REPLY sentinel', () => {
    expect(shouldSkipPushForMessage('NO_REPLY')).toBe('silent reply')
    expect(shouldSkipPushForMessage(' NO_REPLY ')).toBe('silent reply')
  })

  test('skips heartbeat ack when HEARTBEAT_OK is the only content', () => {
    expect(shouldSkipPushForMessage('HEARTBEAT_OK')).toBe('heartbeat ack')
    expect(shouldSkipPushForMessage('HEARTBEAT_OK.')).toBe('heartbeat ack')
    expect(shouldSkipPushForMessage('HEARTBEAT_OK\n')).toBe('heartbeat ack')
  })

  test('does NOT skip meaningful content ending with HEARTBEAT_OK', () => {
    expect(shouldSkipPushForMessage('All good. HEARTBEAT_OK')).toBeNull()
    expect(shouldSkipPushForMessage('Nothing to report. HEARTBEAT_OK。')).toBeNull()
  })

  test('does NOT skip verbose heartbeat response with content before HEARTBEAT_OK', () => {
    const verbose =
      'The user said hello recently. Looking at HEARTBEAT.md checklist: nothing needs attention. HEARTBEAT_OK'
    expect(shouldSkipPushForMessage(verbose)).toBeNull()
  })

  test('does not skip message mentioning HEARTBEAT_OK mid-text', () => {
    expect(
      shouldSkipPushForMessage('HEARTBEAT_OK is a status code I output after each check.'),
    ).toBeNull()
  })

  test('skips system prompt leak', () => {
    expect(
      shouldSkipPushForMessage('Here is some Conversation info (untrusted metadata) text'),
    ).toBe('system prompt leak')
  })

  test('does not skip normal assistant messages', () => {
    expect(shouldSkipPushForMessage('Hey! How can I help you?')).toBeNull()
    expect(shouldSkipPushForMessage('Here is the weather report for today.')).toBeNull()
    expect(shouldSkipPushForMessage('I completed the task you asked about.')).toBeNull()
  })
})

describe('offline-push with filtered messages', () => {
  test('skips push for NO_REPLY message', async () => {
    const {api, logs, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!(
      {messages: [{role: 'assistant', content: 'NO_REPLY'}]},
      {sessionKey: 'agent:clawly:main'},
    )

    expect(logs).toContainEqual({
      level: 'info',
      msg: expect.stringContaining('skipped (filtered: silent reply)'),
    })
    expect(logs.filter((l) => l.msg.includes('notified'))).toHaveLength(0)
  })

  test('skips push for heartbeat ack', async () => {
    const {api, logs, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!(
      {messages: [{role: 'assistant', content: 'HEARTBEAT_OK'}]},
      {sessionKey: 'agent:clawly:main'},
    )

    expect(logs).toContainEqual({
      level: 'info',
      msg: expect.stringContaining('skipped (filtered: heartbeat ack)'),
    })
    expect(logs.filter((l) => l.msg.includes('notified'))).toHaveLength(0)
  })

  test('skips push for empty assistant text', async () => {
    const {api, logs, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!(
      {messages: [{role: 'assistant', content: '   '}]},
      {sessionKey: 'agent:clawly:main'},
    )

    expect(logs).toContainEqual({
      level: 'info',
      msg: expect.stringContaining('skipped (filtered: empty assistant)'),
    })
  })

  test('sends push for meaningful heartbeat response and strips HEARTBEAT_OK from body', async () => {
    const {api, logs, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!(
      {
        messages: [
          {
            role: 'assistant',
            content: 'Hey! Just checking in — saw some interesting news today.\n\nHEARTBEAT_OK',
          },
        ],
      },
      {sessionKey: 'agent:clawly:main'},
    )

    expect(logs).toContainEqual({
      level: 'info',
      msg: expect.stringContaining('notified (session=agent:clawly:main)'),
    })
    expect(lastPushOpts?.body).toBe('Hey! Just checking in — saw some interesting news today.')
  })

  test('sends push for normal message text', async () => {
    const {api, logs, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!(
      {messages: [{role: 'assistant', content: 'I finished the task you asked about!'}]},
      {sessionKey: 'agent:clawly:main'},
    )

    expect(logs).toContainEqual({
      level: 'info',
      msg: expect.stringContaining('notified (session=agent:clawly:main)'),
    })
  })

  test('sends push when event has no messages (safe default)', async () => {
    const {api, logs, handlers} = createMockApi()
    registerOfflinePush(api)

    await handlers.get('agent_end')!({}, {sessionKey: 'agent:clawly:main'})

    expect(logs).toContainEqual({
      level: 'info',
      msg: expect.stringContaining('notified (session=agent:clawly:main)'),
    })
  })
})
