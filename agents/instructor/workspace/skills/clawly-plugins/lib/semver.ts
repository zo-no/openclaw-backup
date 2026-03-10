export interface SemVer {
  major: number
  minor: number
  patch: number
  prerelease: string | undefined
  raw: string
}

const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-(.+))?$/

export function parseSemVer(version: string): SemVer | null {
  const m = version.trim().match(SEMVER_RE)
  if (!m) return null
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] ?? undefined,
    raw: version.trim(),
  }
}

export function compareSemVer(a: string, b: string): -1 | 0 | 1 | null {
  const pa = parseSemVer(a)
  const pb = parseSemVer(b)
  if (!pa || !pb) return null

  for (const key of ['major', 'minor', 'patch'] as const) {
    if (pa[key] > pb[key]) return 1
    if (pa[key] < pb[key]) return -1
  }

  // Both equal in major.minor.patch — compare prerelease
  // A release (no prerelease) is greater than a prerelease
  if (!pa.prerelease && pb.prerelease) return 1
  if (pa.prerelease && !pb.prerelease) return -1

  return 0
}

export function isUpdateAvailable(current: string, latest: string): boolean {
  const pl = parseSemVer(latest)
  if (!pl || pl.prerelease) return false // latest must be stable
  const cmp = compareSemVer(latest, current)
  return cmp === 1
}
