/**
 * Token Bucket Rate Limiter for ProductBoard API
 */
const DEFAULT_OPTIONS = {
    maxTokens: 100, // 100 requests
    refillRate: 100, // Refill completely
    refillInterval: 60 * 1000, // Per minute
};
export class RateLimiter {
    tokens;
    lastRefill;
    options;
    constructor(options = {}) {
        this.options = { ...DEFAULT_OPTIONS, ...options };
        this.tokens = this.options.maxTokens;
        this.lastRefill = Date.now();
    }
    /**
     * Refill tokens based on elapsed time
     */
    refill() {
        const now = Date.now();
        const elapsed = now - this.lastRefill;
        const intervals = Math.floor(elapsed / this.options.refillInterval);
        if (intervals > 0) {
            this.tokens = Math.min(this.options.maxTokens, this.tokens + intervals * this.options.refillRate);
            this.lastRefill = now - (elapsed % this.options.refillInterval);
        }
    }
    /**
     * Try to acquire a token
     * @returns true if token was acquired, false if rate limited
     */
    tryAcquire() {
        this.refill();
        if (this.tokens > 0) {
            this.tokens--;
            return true;
        }
        return false;
    }
    /**
     * Acquire a token, waiting if necessary
     * @returns Promise that resolves when a token is available
     */
    async acquire() {
        if (this.tryAcquire()) {
            return;
        }
        // Wait until next refill
        const waitTime = this.getWaitTime();
        await this.sleep(waitTime);
        await this.acquire();
    }
    /**
     * Get the time in milliseconds until a token is available
     */
    getWaitTime() {
        this.refill();
        if (this.tokens > 0) {
            return 0;
        }
        const elapsed = Date.now() - this.lastRefill;
        return this.options.refillInterval - elapsed;
    }
    /**
     * Get current token count
     */
    getTokens() {
        this.refill();
        return this.tokens;
    }
    /**
     * Reset the rate limiter to full capacity
     */
    reset() {
        this.tokens = this.options.maxTokens;
        this.lastRefill = Date.now();
    }
    /**
     * Check if rate limited without consuming a token
     */
    isRateLimited() {
        this.refill();
        return this.tokens <= 0;
    }
    /**
     * Get rate limiter statistics
     */
    stats() {
        return {
            tokens: this.getTokens(),
            maxTokens: this.options.maxTokens,
            waitTime: this.getWaitTime(),
        };
    }
    sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}
// Singleton instance for the plugin
let rateLimiterInstance = null;
export function getRateLimiter(options) {
    if (!rateLimiterInstance) {
        rateLimiterInstance = new RateLimiter(options);
    }
    return rateLimiterInstance;
}
export function resetRateLimiter() {
    rateLimiterInstance = null;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicmF0ZS1saW1pdGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL3V0aWxzL3JhdGUtbGltaXRlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQTs7R0FFRztBQVdILE1BQU0sZUFBZSxHQUF1QjtJQUMxQyxTQUFTLEVBQUUsR0FBRyxFQUFFLGVBQWU7SUFDL0IsVUFBVSxFQUFFLEdBQUcsRUFBRSxvQkFBb0I7SUFDckMsY0FBYyxFQUFFLEVBQUUsR0FBRyxJQUFJLEVBQUUsYUFBYTtDQUN6QyxDQUFDO0FBRUYsTUFBTSxPQUFPLFdBQVc7SUFDZCxNQUFNLENBQVM7SUFDZixVQUFVLENBQVM7SUFDVixPQUFPLENBQXFCO0lBRTdDLFlBQVksVUFBdUMsRUFBRTtRQUNuRCxJQUFJLENBQUMsT0FBTyxHQUFHLEVBQUUsR0FBRyxlQUFlLEVBQUUsR0FBRyxPQUFPLEVBQUUsQ0FBQztRQUNsRCxJQUFJLENBQUMsTUFBTSxHQUFHLElBQUksQ0FBQyxPQUFPLENBQUMsU0FBUyxDQUFDO1FBQ3JDLElBQUksQ0FBQyxVQUFVLEdBQUcsSUFBSSxDQUFDLEdBQUcsRUFBRSxDQUFDO0lBQy9CLENBQUM7SUFFRDs7T0FFRztJQUNLLE1BQU07UUFDWixNQUFNLEdBQUcsR0FBRyxJQUFJLENBQUMsR0FBRyxFQUFFLENBQUM7UUFDdkIsTUFBTSxPQUFPLEdBQUcsR0FBRyxHQUFHLElBQUksQ0FBQyxVQUFVLENBQUM7UUFDdEMsTUFBTSxTQUFTLEdBQUcsSUFBSSxDQUFDLEtBQUssQ0FBQyxPQUFPLEdBQUcsSUFBSSxDQUFDLE9BQU8sQ0FBQyxjQUFjLENBQUMsQ0FBQztRQUVwRSxJQUFJLFNBQVMsR0FBRyxDQUFDLEVBQUUsQ0FBQztZQUNsQixJQUFJLENBQUMsTUFBTSxHQUFHLElBQUksQ0FBQyxHQUFHLENBQ3BCLElBQUksQ0FBQyxPQUFPLENBQUMsU0FBUyxFQUN0QixJQUFJLENBQUMsTUFBTSxHQUFHLFNBQVMsR0FBRyxJQUFJLENBQUMsT0FBTyxDQUFDLFVBQVUsQ0FDbEQsQ0FBQztZQUNGLElBQUksQ0FBQyxVQUFVLEdBQUcsR0FBRyxHQUFHLENBQUMsT0FBTyxHQUFHLElBQUksQ0FBQyxPQUFPLENBQUMsY0FBYyxDQUFDLENBQUM7UUFDbEUsQ0FBQztJQUNILENBQUM7SUFFRDs7O09BR0c7SUFDSCxVQUFVO1FBQ1IsSUFBSSxDQUFDLE1BQU0sRUFBRSxDQUFDO1FBRWQsSUFBSSxJQUFJLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDO1lBQ3BCLElBQUksQ0FBQyxNQUFNLEVBQUUsQ0FBQztZQUNkLE9BQU8sSUFBSSxDQUFDO1FBQ2QsQ0FBQztRQUVELE9BQU8sS0FBSyxDQUFDO0lBQ2YsQ0FBQztJQUVEOzs7T0FHRztJQUNILEtBQUssQ0FBQyxPQUFPO1FBQ1gsSUFBSSxJQUFJLENBQUMsVUFBVSxFQUFFLEVBQUUsQ0FBQztZQUN0QixPQUFPO1FBQ1QsQ0FBQztRQUVELHlCQUF5QjtRQUN6QixNQUFNLFFBQVEsR0FBRyxJQUFJLENBQUMsV0FBVyxFQUFFLENBQUM7UUFDcEMsTUFBTSxJQUFJLENBQUMsS0FBSyxDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQzNCLE1BQU0sSUFBSSxDQUFDLE9BQU8sRUFBRSxDQUFDO0lBQ3ZCLENBQUM7SUFFRDs7T0FFRztJQUNILFdBQVc7UUFDVCxJQUFJLENBQUMsTUFBTSxFQUFFLENBQUM7UUFFZCxJQUFJLElBQUksQ0FBQyxNQUFNLEdBQUcsQ0FBQyxFQUFFLENBQUM7WUFDcEIsT0FBTyxDQUFDLENBQUM7UUFDWCxDQUFDO1FBRUQsTUFBTSxPQUFPLEdBQUcsSUFBSSxDQUFDLEdBQUcsRUFBRSxHQUFHLElBQUksQ0FBQyxVQUFVLENBQUM7UUFDN0MsT0FBTyxJQUFJLENBQUMsT0FBTyxDQUFDLGNBQWMsR0FBRyxPQUFPLENBQUM7SUFDL0MsQ0FBQztJQUVEOztPQUVHO0lBQ0gsU0FBUztRQUNQLElBQUksQ0FBQyxNQUFNLEVBQUUsQ0FBQztRQUNkLE9BQU8sSUFBSSxDQUFDLE1BQU0sQ0FBQztJQUNyQixDQUFDO0lBRUQ7O09BRUc7SUFDSCxLQUFLO1FBQ0gsSUFBSSxDQUFDLE1BQU0sR0FBRyxJQUFJLENBQUMsT0FBTyxDQUFDLFNBQVMsQ0FBQztRQUNyQyxJQUFJLENBQUMsVUFBVSxHQUFHLElBQUksQ0FBQyxHQUFHLEVBQUUsQ0FBQztJQUMvQixDQUFDO0lBRUQ7O09BRUc7SUFDSCxhQUFhO1FBQ1gsSUFBSSxDQUFDLE1BQU0sRUFBRSxDQUFDO1FBQ2QsT0FBTyxJQUFJLENBQUMsTUFBTSxJQUFJLENBQUMsQ0FBQztJQUMxQixDQUFDO0lBRUQ7O09BRUc7SUFDSCxLQUFLO1FBQ0gsT0FBTztZQUNMLE1BQU0sRUFBRSxJQUFJLENBQUMsU0FBUyxFQUFFO1lBQ3hCLFNBQVMsRUFBRSxJQUFJLENBQUMsT0FBTyxDQUFDLFNBQVM7WUFDakMsUUFBUSxFQUFFLElBQUksQ0FBQyxXQUFXLEVBQUU7U0FDN0IsQ0FBQztJQUNKLENBQUM7SUFFTyxLQUFLLENBQUMsRUFBVTtRQUN0QixPQUFPLElBQUksT0FBTyxDQUFDLENBQUMsT0FBTyxFQUFFLEVBQUUsQ0FBQyxVQUFVLENBQUMsT0FBTyxFQUFFLEVBQUUsQ0FBQyxDQUFDLENBQUM7SUFDM0QsQ0FBQztDQUNGO0FBRUQsb0NBQW9DO0FBQ3BDLElBQUksbUJBQW1CLEdBQXVCLElBQUksQ0FBQztBQUVuRCxNQUFNLFVBQVUsY0FBYyxDQUFDLE9BQXFDO0lBQ2xFLElBQUksQ0FBQyxtQkFBbUIsRUFBRSxDQUFDO1FBQ3pCLG1CQUFtQixHQUFHLElBQUksV0FBVyxDQUFDLE9BQU8sQ0FBQyxDQUFDO0lBQ2pELENBQUM7SUFDRCxPQUFPLG1CQUFtQixDQUFDO0FBQzdCLENBQUM7QUFFRCxNQUFNLFVBQVUsZ0JBQWdCO0lBQzlCLG1CQUFtQixHQUFHLElBQUksQ0FBQztBQUM3QixDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiLyoqXG4gKiBUb2tlbiBCdWNrZXQgUmF0ZSBMaW1pdGVyIGZvciBQcm9kdWN0Qm9hcmQgQVBJXG4gKi9cblxuZXhwb3J0IGludGVyZmFjZSBSYXRlTGltaXRlck9wdGlvbnMge1xuICAvKiogTWF4aW11bSB0b2tlbnMgaW4gdGhlIGJ1Y2tldCAqL1xuICBtYXhUb2tlbnM6IG51bWJlcjtcbiAgLyoqIFRva2VucyBhZGRlZCBwZXIgaW50ZXJ2YWwgKi9cbiAgcmVmaWxsUmF0ZTogbnVtYmVyO1xuICAvKiogUmVmaWxsIGludGVydmFsIGluIG1pbGxpc2Vjb25kcyAqL1xuICByZWZpbGxJbnRlcnZhbDogbnVtYmVyO1xufVxuXG5jb25zdCBERUZBVUxUX09QVElPTlM6IFJhdGVMaW1pdGVyT3B0aW9ucyA9IHtcbiAgbWF4VG9rZW5zOiAxMDAsIC8vIDEwMCByZXF1ZXN0c1xuICByZWZpbGxSYXRlOiAxMDAsIC8vIFJlZmlsbCBjb21wbGV0ZWx5XG4gIHJlZmlsbEludGVydmFsOiA2MCAqIDEwMDAsIC8vIFBlciBtaW51dGVcbn07XG5cbmV4cG9ydCBjbGFzcyBSYXRlTGltaXRlciB7XG4gIHByaXZhdGUgdG9rZW5zOiBudW1iZXI7XG4gIHByaXZhdGUgbGFzdFJlZmlsbDogbnVtYmVyO1xuICBwcml2YXRlIHJlYWRvbmx5IG9wdGlvbnM6IFJhdGVMaW1pdGVyT3B0aW9ucztcblxuICBjb25zdHJ1Y3RvcihvcHRpb25zOiBQYXJ0aWFsPFJhdGVMaW1pdGVyT3B0aW9ucz4gPSB7fSkge1xuICAgIHRoaXMub3B0aW9ucyA9IHsgLi4uREVGQVVMVF9PUFRJT05TLCAuLi5vcHRpb25zIH07XG4gICAgdGhpcy50b2tlbnMgPSB0aGlzLm9wdGlvbnMubWF4VG9rZW5zO1xuICAgIHRoaXMubGFzdFJlZmlsbCA9IERhdGUubm93KCk7XG4gIH1cblxuICAvKipcbiAgICogUmVmaWxsIHRva2VucyBiYXNlZCBvbiBlbGFwc2VkIHRpbWVcbiAgICovXG4gIHByaXZhdGUgcmVmaWxsKCk6IHZvaWQge1xuICAgIGNvbnN0IG5vdyA9IERhdGUubm93KCk7XG4gICAgY29uc3QgZWxhcHNlZCA9IG5vdyAtIHRoaXMubGFzdFJlZmlsbDtcbiAgICBjb25zdCBpbnRlcnZhbHMgPSBNYXRoLmZsb29yKGVsYXBzZWQgLyB0aGlzLm9wdGlvbnMucmVmaWxsSW50ZXJ2YWwpO1xuXG4gICAgaWYgKGludGVydmFscyA+IDApIHtcbiAgICAgIHRoaXMudG9rZW5zID0gTWF0aC5taW4oXG4gICAgICAgIHRoaXMub3B0aW9ucy5tYXhUb2tlbnMsXG4gICAgICAgIHRoaXMudG9rZW5zICsgaW50ZXJ2YWxzICogdGhpcy5vcHRpb25zLnJlZmlsbFJhdGVcbiAgICAgICk7XG4gICAgICB0aGlzLmxhc3RSZWZpbGwgPSBub3cgLSAoZWxhcHNlZCAlIHRoaXMub3B0aW9ucy5yZWZpbGxJbnRlcnZhbCk7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIFRyeSB0byBhY3F1aXJlIGEgdG9rZW5cbiAgICogQHJldHVybnMgdHJ1ZSBpZiB0b2tlbiB3YXMgYWNxdWlyZWQsIGZhbHNlIGlmIHJhdGUgbGltaXRlZFxuICAgKi9cbiAgdHJ5QWNxdWlyZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLnJlZmlsbCgpO1xuXG4gICAgaWYgKHRoaXMudG9rZW5zID4gMCkge1xuICAgICAgdGhpcy50b2tlbnMtLTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIC8qKlxuICAgKiBBY3F1aXJlIGEgdG9rZW4sIHdhaXRpbmcgaWYgbmVjZXNzYXJ5XG4gICAqIEByZXR1cm5zIFByb21pc2UgdGhhdCByZXNvbHZlcyB3aGVuIGEgdG9rZW4gaXMgYXZhaWxhYmxlXG4gICAqL1xuICBhc3luYyBhY3F1aXJlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLnRyeUFjcXVpcmUoKSkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFdhaXQgdW50aWwgbmV4dCByZWZpbGxcbiAgICBjb25zdCB3YWl0VGltZSA9IHRoaXMuZ2V0V2FpdFRpbWUoKTtcbiAgICBhd2FpdCB0aGlzLnNsZWVwKHdhaXRUaW1lKTtcbiAgICBhd2FpdCB0aGlzLmFjcXVpcmUoKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBHZXQgdGhlIHRpbWUgaW4gbWlsbGlzZWNvbmRzIHVudGlsIGEgdG9rZW4gaXMgYXZhaWxhYmxlXG4gICAqL1xuICBnZXRXYWl0VGltZSgpOiBudW1iZXIge1xuICAgIHRoaXMucmVmaWxsKCk7XG5cbiAgICBpZiAodGhpcy50b2tlbnMgPiAwKSB7XG4gICAgICByZXR1cm4gMDtcbiAgICB9XG5cbiAgICBjb25zdCBlbGFwc2VkID0gRGF0ZS5ub3coKSAtIHRoaXMubGFzdFJlZmlsbDtcbiAgICByZXR1cm4gdGhpcy5vcHRpb25zLnJlZmlsbEludGVydmFsIC0gZWxhcHNlZDtcbiAgfVxuXG4gIC8qKlxuICAgKiBHZXQgY3VycmVudCB0b2tlbiBjb3VudFxuICAgKi9cbiAgZ2V0VG9rZW5zKCk6IG51bWJlciB7XG4gICAgdGhpcy5yZWZpbGwoKTtcbiAgICByZXR1cm4gdGhpcy50b2tlbnM7XG4gIH1cblxuICAvKipcbiAgICogUmVzZXQgdGhlIHJhdGUgbGltaXRlciB0byBmdWxsIGNhcGFjaXR5XG4gICAqL1xuICByZXNldCgpOiB2b2lkIHtcbiAgICB0aGlzLnRva2VucyA9IHRoaXMub3B0aW9ucy5tYXhUb2tlbnM7XG4gICAgdGhpcy5sYXN0UmVmaWxsID0gRGF0ZS5ub3coKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBDaGVjayBpZiByYXRlIGxpbWl0ZWQgd2l0aG91dCBjb25zdW1pbmcgYSB0b2tlblxuICAgKi9cbiAgaXNSYXRlTGltaXRlZCgpOiBib29sZWFuIHtcbiAgICB0aGlzLnJlZmlsbCgpO1xuICAgIHJldHVybiB0aGlzLnRva2VucyA8PSAwO1xuICB9XG5cbiAgLyoqXG4gICAqIEdldCByYXRlIGxpbWl0ZXIgc3RhdGlzdGljc1xuICAgKi9cbiAgc3RhdHMoKTogeyB0b2tlbnM6IG51bWJlcjsgbWF4VG9rZW5zOiBudW1iZXI7IHdhaXRUaW1lOiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHRva2VuczogdGhpcy5nZXRUb2tlbnMoKSxcbiAgICAgIG1heFRva2VuczogdGhpcy5vcHRpb25zLm1heFRva2VucyxcbiAgICAgIHdhaXRUaW1lOiB0aGlzLmdldFdhaXRUaW1lKCksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc2xlZXAobXM6IG51bWJlcik6IFByb21pc2U8dm9pZD4ge1xuICAgIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCBtcykpO1xuICB9XG59XG5cbi8vIFNpbmdsZXRvbiBpbnN0YW5jZSBmb3IgdGhlIHBsdWdpblxubGV0IHJhdGVMaW1pdGVySW5zdGFuY2U6IFJhdGVMaW1pdGVyIHwgbnVsbCA9IG51bGw7XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRSYXRlTGltaXRlcihvcHRpb25zPzogUGFydGlhbDxSYXRlTGltaXRlck9wdGlvbnM+KTogUmF0ZUxpbWl0ZXIge1xuICBpZiAoIXJhdGVMaW1pdGVySW5zdGFuY2UpIHtcbiAgICByYXRlTGltaXRlckluc3RhbmNlID0gbmV3IFJhdGVMaW1pdGVyKG9wdGlvbnMpO1xuICB9XG4gIHJldHVybiByYXRlTGltaXRlckluc3RhbmNlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmVzZXRSYXRlTGltaXRlcigpOiB2b2lkIHtcbiAgcmF0ZUxpbWl0ZXJJbnN0YW5jZSA9IG51bGw7XG59XG4iXX0=