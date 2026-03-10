/**
 * UsageCollector — collects token usage from agent_end hook messages.
 *
 * The collector maintains per-run usage counters.
 * RunTracker calls getAndResetUsage() at run completion to include
 * token usage in the PATCH payload.
 */
export class UsageCollector {
    // Per-run accumulator (reset between runs)
    runInputTokens = 0;
    runOutputTokens = 0;
    runEstimatedCost = 0;
    // Tracks message count at run start so agent_end can skip old messages
    _messageCountAtRunStart = 0;
    /** Store how many messages existed before the current run started. */
    setRunStartMessageCount(count) {
        this._messageCountAtRunStart = count;
    }
    /** Get the message offset for the current run. */
    getRunStartMessageCount() {
        return this._messageCountAtRunStart;
    }
    /**
     * Record a model usage event.
     * Called from the diagnostic event handler.
     */
    recordUsage(data) {
        const input = data.inputTokens ?? 0;
        const output = data.outputTokens ?? 0;
        const cost = data.cost ?? 0;
        this.runInputTokens += input;
        this.runOutputTokens += output;
        this.runEstimatedCost += cost;
    }
    /**
     * Get usage for the current run and reset run counters.
     * Called by RunTracker on complete()/fail().
     */
    getAndResetUsage() {
        const usage = {
            inputTokens: this.runInputTokens,
            outputTokens: this.runOutputTokens,
            totalTokens: this.runInputTokens + this.runOutputTokens,
            estimatedCost: Math.round(this.runEstimatedCost * 1_000_000) / 1_000_000, // 6 decimal places
        };
        this.runInputTokens = 0;
        this.runOutputTokens = 0;
        this.runEstimatedCost = 0;
        return usage;
    }
}
// ── Module-level singleton ──────────────────────────────────────────────
let _collector = null;
export function setUsageCollector(collector) {
    _collector = collector;
}
export function getUsageCollector() {
    return _collector;
}
//# sourceMappingURL=usage-collector.js.map