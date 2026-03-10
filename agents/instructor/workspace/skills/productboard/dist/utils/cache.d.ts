/**
 * LRU Cache for ProductBoard API responses
 */
export interface CacheOptions {
    /** Time-to-live in milliseconds */
    ttl: number;
    /** Maximum number of items to cache */
    max: number;
}
export declare class ApiCache {
    private cache;
    constructor(options?: Partial<CacheOptions>);
    /**
     * Generate a cache key from tool name and parameters
     */
    static generateKey(tool: string, params: Record<string, unknown>): string;
    /**
     * Get a value from the cache
     */
    get<T>(key: string): T | undefined;
    /**
     * Set a value in the cache
     */
    set<T>(key: string, value: T, ttl?: number): void;
    /**
     * Check if a key exists in the cache
     */
    has(key: string): boolean;
    /**
     * Delete a value from the cache
     */
    delete(key: string): boolean;
    /**
     * Clear all values from the cache
     */
    clear(): void;
    /**
     * Invalidate cache entries matching a pattern
     */
    invalidatePattern(pattern: string): number;
    /**
     * Get cache statistics
     */
    stats(): {
        size: number;
        max: number;
    };
    /**
     * Wrap an async function with caching
     */
    wrap<T>(key: string, fn: () => Promise<T>, ttl?: number): Promise<T>;
}
export declare function getCache(options?: Partial<CacheOptions>): ApiCache;
export declare function resetCache(): void;
