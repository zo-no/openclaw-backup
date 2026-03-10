/**
 * UsageCollector — collects token usage from agent_end hook messages.
 *
 * The collector maintains per-run usage counters.
 * RunTracker calls getAndResetUsage() at run completion to include
 * token usage in the PATCH payload.
 */
export interface TokenUsage {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    estimatedCost: number;
}
export declare class UsageCollector {
    private runInputTokens;
    private runOutputTokens;
    private runEstimatedCost;
    private _messageCountAtRunStart;
    /** Store how many messages existed before the current run started. */
    setRunStartMessageCount(count: number): void;
    /** Get the message offset for the current run. */
    getRunStartMessageCount(): number;
    /**
     * Record a model usage event.
     * Called from the diagnostic event handler.
     */
    recordUsage(data: {
        inputTokens?: number;
        outputTokens?: number;
        cost?: number;
    }): void;
    /**
     * Get usage for the current run and reset run counters.
     * Called by RunTracker on complete()/fail().
     */
    getAndResetUsage(): TokenUsage;
}
export declare function setUsageCollector(collector: UsageCollector | null): void;
export declare function getUsageCollector(): UsageCollector | null;
