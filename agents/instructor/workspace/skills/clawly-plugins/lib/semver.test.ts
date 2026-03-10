import {describe, expect, test} from 'bun:test'
import {compareSemVer, isUpdateAvailable, parseSemVer} from './semver'

describe('parseSemVer', () => {
  test('parses simple version', () => {
    const v = parseSemVer('1.2.3')
    expect(v).toEqual({major: 1, minor: 2, patch: 3, prerelease: undefined, raw: '1.2.3'})
  })

  test('parses version with v prefix', () => {
    const v = parseSemVer('v1.2.3')
    expect(v).toEqual({major: 1, minor: 2, patch: 3, prerelease: undefined, raw: 'v1.2.3'})
  })

  test('parses version with prerelease', () => {
    const v = parseSemVer('1.2.3-beta.1')
    expect(v).toEqual({major: 1, minor: 2, patch: 3, prerelease: 'beta.1', raw: '1.2.3-beta.1'})
  })

  test('returns null for invalid input', () => {
    expect(parseSemVer('')).toBeNull()
    expect(parseSemVer('abc')).toBeNull()
    expect(parseSemVer('1.2')).toBeNull()
    expect(parseSemVer('1.2.3.4')).toBeNull()
  })

  test('trims whitespace', () => {
    const v = parseSemVer('  1.0.0  ')
    expect(v?.major).toBe(1)
  })
})

describe('compareSemVer', () => {
  test('equal versions return 0', () => {
    expect(compareSemVer('1.0.0', '1.0.0')).toBe(0)
  })

  test('major difference', () => {
    expect(compareSemVer('2.0.0', '1.0.0')).toBe(1)
    expect(compareSemVer('1.0.0', '2.0.0')).toBe(-1)
  })

  test('minor difference', () => {
    expect(compareSemVer('1.1.0', '1.0.0')).toBe(1)
    expect(compareSemVer('1.0.0', '1.1.0')).toBe(-1)
  })

  test('patch difference', () => {
    expect(compareSemVer('1.0.1', '1.0.0')).toBe(1)
    expect(compareSemVer('1.0.0', '1.0.1')).toBe(-1)
  })

  test('release > prerelease at same version', () => {
    expect(compareSemVer('1.0.0', '1.0.0-beta.1')).toBe(1)
    expect(compareSemVer('1.0.0-beta.1', '1.0.0')).toBe(-1)
  })

  test('two prereleases at same version return 0', () => {
    expect(compareSemVer('1.0.0-alpha', '1.0.0-beta')).toBe(0)
  })

  test('returns null for invalid input', () => {
    expect(compareSemVer('abc', '1.0.0')).toBeNull()
    expect(compareSemVer('1.0.0', 'abc')).toBeNull()
  })
})

describe('isUpdateAvailable', () => {
  test('returns true when latest > current', () => {
    expect(isUpdateAvailable('1.0.0', '1.1.0')).toBe(true)
    expect(isUpdateAvailable('1.0.0', '2.0.0')).toBe(true)
    expect(isUpdateAvailable('1.5.0', '1.5.1')).toBe(true)
  })

  test('returns false when latest <= current', () => {
    expect(isUpdateAvailable('1.0.0', '1.0.0')).toBe(false)
    expect(isUpdateAvailable('2.0.0', '1.0.0')).toBe(false)
  })

  test('returns false when latest is prerelease', () => {
    expect(isUpdateAvailable('1.0.0', '2.0.0-beta.1')).toBe(false)
  })

  test('returns false for invalid input', () => {
    expect(isUpdateAvailable('abc', '1.0.0')).toBe(false)
    expect(isUpdateAvailable('1.0.0', 'abc')).toBe(false)
  })
})
