interface CacheEntry<V> {
  value: V
  expiresAt: number
}

export class LruCache<V> {
  private map = new Map<string, CacheEntry<V>>()
  private maxSize: number
  private ttlMs: number

  constructor(opts: {maxSize: number; ttlMs: number}) {
    this.maxSize = opts.maxSize
    this.ttlMs = opts.ttlMs
  }

  get(key: string): V | undefined {
    const entry = this.map.get(key)
    if (!entry) return undefined
    if (Date.now() > entry.expiresAt) {
      this.map.delete(key)
      return undefined
    }
    // Refresh position: delete and re-insert (Map preserves insertion order)
    this.map.delete(key)
    this.map.set(key, entry)
    return entry.value
  }

  set(key: string, value: V): void {
    this.map.delete(key)
    if (this.map.size >= this.maxSize) {
      // Evict oldest (first entry)
      const oldest = this.map.keys().next().value
      if (oldest !== undefined) this.map.delete(oldest)
    }
    this.map.set(key, {value, expiresAt: Date.now() + this.ttlMs})
  }

  delete(key: string): boolean {
    return this.map.delete(key)
  }

  clear(): void {
    this.map.clear()
  }

  get size(): number {
    return this.map.size
  }
}
