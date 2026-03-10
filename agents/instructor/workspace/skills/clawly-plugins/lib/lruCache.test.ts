import {afterEach, beforeEach, describe, expect, jest, test} from 'bun:test'
import {LruCache} from './lruCache'

describe('LruCache', () => {
  test('get returns undefined for missing key', () => {
    const cache = new LruCache<string>({maxSize: 3, ttlMs: 60_000})
    expect(cache.get('missing')).toBeUndefined()
  })

  test('set and get', () => {
    const cache = new LruCache<number>({maxSize: 3, ttlMs: 60_000})
    cache.set('a', 1)
    expect(cache.get('a')).toBe(1)
    expect(cache.size).toBe(1)
  })

  test('evicts oldest when over maxSize', () => {
    const cache = new LruCache<number>({maxSize: 2, ttlMs: 60_000})
    cache.set('a', 1)
    cache.set('b', 2)
    cache.set('c', 3)
    expect(cache.get('a')).toBeUndefined()
    expect(cache.get('b')).toBe(2)
    expect(cache.get('c')).toBe(3)
    expect(cache.size).toBe(2)
  })

  test('get refreshes position (prevents eviction)', () => {
    const cache = new LruCache<number>({maxSize: 2, ttlMs: 60_000})
    cache.set('a', 1)
    cache.set('b', 2)
    // Access 'a' to refresh its position
    cache.get('a')
    // Insert 'c' — should evict 'b' (now oldest) instead of 'a'
    cache.set('c', 3)
    expect(cache.get('a')).toBe(1)
    expect(cache.get('b')).toBeUndefined()
    expect(cache.get('c')).toBe(3)
  })

  test('expired entries return undefined', () => {
    const now = Date.now()
    jest.setSystemTime(new Date(now))

    const cache = new LruCache<string>({maxSize: 5, ttlMs: 1000})
    cache.set('x', 'val')
    expect(cache.get('x')).toBe('val')

    // Advance past TTL
    jest.setSystemTime(new Date(now + 1001))
    expect(cache.get('x')).toBeUndefined()
    expect(cache.size).toBe(0)

    jest.restoreAllMocks()
  })

  test('delete removes entry', () => {
    const cache = new LruCache<number>({maxSize: 5, ttlMs: 60_000})
    cache.set('a', 1)
    expect(cache.delete('a')).toBe(true)
    expect(cache.get('a')).toBeUndefined()
    expect(cache.delete('a')).toBe(false)
  })

  test('clear removes all entries', () => {
    const cache = new LruCache<number>({maxSize: 5, ttlMs: 60_000})
    cache.set('a', 1)
    cache.set('b', 2)
    cache.clear()
    expect(cache.size).toBe(0)
    expect(cache.get('a')).toBeUndefined()
  })

  test('overwriting a key updates value and refreshes position', () => {
    const cache = new LruCache<number>({maxSize: 2, ttlMs: 60_000})
    cache.set('a', 1)
    cache.set('b', 2)
    cache.set('a', 10)
    // 'a' is refreshed, 'b' is oldest
    cache.set('c', 3)
    expect(cache.get('a')).toBe(10)
    expect(cache.get('b')).toBeUndefined()
    expect(cache.get('c')).toBe(3)
  })
})
