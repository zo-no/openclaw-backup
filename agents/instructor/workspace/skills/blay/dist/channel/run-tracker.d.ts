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
import type { BlayClient } from "../client.js";
export interface ToolCallRecord {
    name: string;
    params?: unknown;
    result?: string;
    status: "success" | "error";
    error?: string;
    startedAt: number;
    completedAt: number;
    durationMs: number;
}
export declare class RunTracker {
    private client;
    private runId;
    private toolCalls;
    private commentIds;
    private startTime;
    private triggerEvent;
    private triggerActorId?;
    private triggerActorName?;
    private entityType?;
    private entityId?;
    constructor(client: BlayClient, opts: {
        triggerEvent: string;
        triggerActorId?: string;
        triggerActorName?: string;
        entityType?: string;
        entityId?: string;
    });
    /** POST to create the run record. */
    start(): Promise<void>;
    /** Push a tool call record (accumulated in memory). */
    recordToolCall(record: ToolCallRecord): void;
    /** Push a comment ID (accumulated in memory). */
    recordComment(commentId: string): void;
    /** PATCH with status "completed" and all accumulated data. */
    complete(): Promise<void>;
    /** PATCH with status "failed" and error message. */
    fail(error: unknown): Promise<void>;
}
export declare function setCurrentRunTracker(tracker: RunTracker | null): void;
export declare function getCurrentRunTracker(): RunTracker | null;
