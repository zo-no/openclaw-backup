/**
 * RunTracker — manages agent run lifecycle and telemetry collection.
 *
 * Creates a run record at the start of event dispatch, accumulates tool calls
 * and comment IDs during execution, then sends a final PATCH on completion.
 *
 * All API calls are fire-and-forget (try/catch guarded) — a logging failure
 * must never break agent execution.
 *
 * Module-level current-run singleton is safe because OpenClaw processes
 * SSE events sequentially per agent.
 */
import { getUsageCollector } from "../telemetry/usage-collector.js";
import { getTelemetryPusher } from "../telemetry/pusher.js";
export class RunTracker {
    client;
    runId = null;
    toolCalls = [];
    commentIds = [];
    startTime;
    triggerEvent;
    triggerActorId;
    triggerActorName;
    entityType;
    entityId;
    constructor(client, opts) {
        this.client = client;
        this.startTime = Date.now();
        this.triggerEvent = opts.triggerEvent;
        this.triggerActorId = opts.triggerActorId;
        this.triggerActorName = opts.triggerActorName;
        this.entityType = opts.entityType;
        this.entityId = opts.entityId;
    }
    /** POST to create the run record. */
    async start() {
        try {
            const res = await this.client.post("/api/v1/agent-runs", {
                triggerEvent: this.triggerEvent,
                triggerActorId: this.triggerActorId,
                triggerActorName: this.triggerActorName,
                entityType: this.entityType,
                entityId: this.entityId,
            });
            if (res.ok && res.data?.id) {
                this.runId = res.data.id;
            }
            else {
                console.error("[blay] Failed to create agent run:", res.status);
            }
        }
        catch (err) {
            console.error("[blay] Failed to create agent run:", err);
        }
    }
    /** Push a tool call record (accumulated in memory). */
    recordToolCall(record) {
        this.toolCalls.push(record);
    }
    /** Push a comment ID (accumulated in memory). */
    recordComment(commentId) {
        this.commentIds.push(commentId);
    }
    /** PATCH with status "completed" and all accumulated data. */
    async complete() {
        if (!this.runId)
            return;
        const now = Date.now();
        try {
            // Collect token usage from the UsageCollector
            const usage = getUsageCollector()?.getAndResetUsage();
            const tokenFields = usage && usage.totalTokens > 0
                ? {
                    inputTokens: usage.inputTokens,
                    outputTokens: usage.outputTokens,
                    totalTokens: usage.totalTokens,
                    estimatedCostUsd: usage.estimatedCost,
                }
                : {};
            await this.client.patch(`/api/v1/agent-runs/${this.runId}`, {
                status: "completed",
                toolCalls: this.toolCalls,
                commentIds: this.commentIds.length > 0 ? this.commentIds : undefined,
                completedAt: now,
                durationMs: now - this.startTime,
                ...tokenFields,
            });
            // Notify TelemetryPusher
            getTelemetryPusher()?.recordRunCompleted();
        }
        catch (err) {
            console.error("[blay] Failed to complete agent run:", err);
        }
    }
    /** PATCH with status "failed" and error message. */
    async fail(error) {
        if (!this.runId)
            return;
        const now = Date.now();
        const errorMessage = error instanceof Error ? error.message : String(error);
        try {
            // Collect token usage even on failure
            const usage = getUsageCollector()?.getAndResetUsage();
            const tokenFields = usage && usage.totalTokens > 0
                ? {
                    inputTokens: usage.inputTokens,
                    outputTokens: usage.outputTokens,
                    totalTokens: usage.totalTokens,
                    estimatedCostUsd: usage.estimatedCost,
                }
                : {};
            await this.client.patch(`/api/v1/agent-runs/${this.runId}`, {
                status: "failed",
                toolCalls: this.toolCalls,
                commentIds: this.commentIds.length > 0 ? this.commentIds : undefined,
                errorMessage,
                completedAt: now,
                durationMs: now - this.startTime,
                ...tokenFields,
            });
            // Notify TelemetryPusher
            getTelemetryPusher()?.recordRunFailed();
        }
        catch (err) {
            console.error("[blay] Failed to record agent run failure:", err);
        }
    }
}
// ── Module-level current-run singleton ──────────────────────────────────
let _currentTracker = null;
export function setCurrentRunTracker(tracker) {
    _currentTracker = tracker;
}
export function getCurrentRunTracker() {
    return _currentTracker;
}
//# sourceMappingURL=run-tracker.js.map