import {describe, expect, test} from 'bun:test'
import {isOnlineEntry} from './presence'

describe('isOnlineEntry', () => {
  test('returns true for reason "foreground"', () => {
    expect(isOnlineEntry({host: 'openclaw-ios', reason: 'foreground'})).toBe(true)
  })

  test('returns true for reason "connect" (backward compat)', () => {
    expect(isOnlineEntry({host: 'openclaw-ios', reason: 'connect'})).toBe(true)
  })

  test('returns false for reason "background"', () => {
    expect(isOnlineEntry({host: 'openclaw-ios', reason: 'background'})).toBe(false)
  })

  test('returns false for reason "disconnect"', () => {
    expect(isOnlineEntry({host: 'openclaw-ios', reason: 'disconnect'})).toBe(false)
  })

  test('returns false for undefined entry (host not found)', () => {
    expect(isOnlineEntry(undefined)).toBe(false)
  })

  test('returns false for entry with no reason', () => {
    expect(isOnlineEntry({host: 'openclaw-ios'})).toBe(false)
  })

  test('returns false for empty entry', () => {
    expect(isOnlineEntry({})).toBe(false)
  })
})
