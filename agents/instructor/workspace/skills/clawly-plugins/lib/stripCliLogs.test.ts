import {describe, expect, test} from 'bun:test'
import {stripCliLogs} from './stripCliLogs'

describe('stripCliLogs', () => {
  test('strips leading log lines', () => {
    const input = [
      '11:40:09 [plugins] echo: registered /clawly_echo command',
      '11:40:09 [plugins] tool: registered clawly_is_user_online agent tool',
      '11:40:09 [plugins] tool: registered clawly_send_app_push agent tool',
      '[{"id":"clawly-plugins","version":"1.5.0"}]',
    ].join('\n')
    expect(stripCliLogs(input)).toBe('[{"id":"clawly-plugins","version":"1.5.0"}]')
  })

  test('returns unchanged when no log lines', () => {
    const input = '{"ok":true}'
    expect(stripCliLogs(input)).toBe('{"ok":true}')
  })

  test('handles single-digit hour', () => {
    const input = '9:05:01 [core] init\n{"data":1}'
    expect(stripCliLogs(input)).toBe('{"data":1}')
  })

  test('returns empty string when all lines are logs', () => {
    const input = '11:00:00 [a] foo\n12:00:00 [b] bar'
    expect(stripCliLogs(input)).toBe('')
  })

  test('preserves multiline JSON after logs', () => {
    const input = ['11:40:09 [plugins] loading', '{', '  "version": "1.0.0"', '}'].join('\n')
    expect(stripCliLogs(input)).toBe('{\n  "version": "1.0.0"\n}')
  })

  test('handles empty input', () => {
    expect(stripCliLogs('')).toBe('')
  })

  test('strips config warnings box between logs and JSON', () => {
    const input = [
      '04:49:48 [plugins] feishu_wiki: Registered feishu_wiki tool',
      '│',
      '◇  Config warnings ──────────────────────╮',
      '│                                         │',
      '│  - plugins.entries.clawly-plugins: ...   │',
      '│                                         │',
      '├─────────────────────────────────────────╯',
      '{"channel":"discord","requests":[]}',
    ].join('\n')
    expect(stripCliLogs(input)).toBe('{"channel":"discord","requests":[]}')
  })

  test('strips ANSI color codes from log lines', () => {
    const input = [
      '\x1b[35m12:46:24 [plugins] presence: registered clawly.isOnline method',
      '\x1b[35m12:46:24 [plugins] registered clawly.plugins.version',
      '[{"id":"clawly-plugins","version":"1.5.0"}]',
    ].join('\n')
    expect(stripCliLogs(input)).toBe('[{"id":"clawly-plugins","version":"1.5.0"}]')
  })

  test('strips log lines without timestamps (after ANSI stripping)', () => {
    const input = [
      '\x1b[35m[plugins] echo: registered /clawly_echo command',
      '\x1b[35m[plugins] tool: registered clawly_send_app_push agent tool',
      '[{"id":"clawly-plugins"}]',
    ].join('\n')
    expect(stripCliLogs(input)).toBe('[{"id":"clawly-plugins"}]')
  })

  test('strips plain log lines without timestamps', () => {
    const input = '[plugins] Loaded clawly-plugins plugin.\n{"ok":true}'
    expect(stripCliLogs(input)).toBe('{"ok":true}')
  })

  test('preserves JSON arrays (not confused with log prefixes)', () => {
    const input = '[{"id":"test"}]'
    expect(stripCliLogs(input)).toBe('[{"id":"test"}]')
  })

  test('handles pretty-printed JSON array starting with lone bracket', () => {
    const input = ['11:40:09 [plugins] loading', '[', '  {"id":"test"}', ']'].join('\n')
    expect(stripCliLogs(input)).toBe('[\n  {"id":"test"}\n]')
  })
})
