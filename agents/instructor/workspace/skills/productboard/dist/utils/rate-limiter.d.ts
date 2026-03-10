/**
 * Token Bucket Rate Limiter for ProductBoard API
 */
export interface RateLimiterOptions {
    /** Maximum tokens in the bucket */
    maxTokens: number;
    /** Tokens added per interval */
    refillRate: number;
    /** Refill interval in milliseconds */
    refillInterval: number;
}
export declare class RateLimiter {
    private tokens;
    private lastRefill;
    private readonly options;
    constructor(options?: Partial<RateLimiterOptions>);
    /**
     * Refill tokens based on elapsed time
     */
    private refill;
    /**
     * Try to acquire a token
     * @returns true if token was acquired, false if rate limited
     */
    tryAcquire(): boolean;
    /**
     * Acquire a token, waiting if necessary
     * @returns Promise that resolves when a token is available
     */
    acquire(): Promise<void>;
    /**
     * Get the time in milliseconds until a token is available
     */
    getWaitTime(): number;
    /**
     * Get current token count
     */
    getTokens(): number;
    /**
     * Reset the rate limiter to full capacity
     */
    reset(): void;
    /**
     * Check if rate limited without consuming a token
     */
    isRateLimited(): boolean;
    /**
     * Get rate limiter statistics
     */
    stats(): {
        tokens: number;
        maxTokens: number;
        waitTime: number;
    };
    private sleep;
}
export declare function getRateLimiter(options?: Partial<RateLimiterOptions>): RateLimiter;
export declare function resetRateLimiter(): void;
