/**
 * Tool Instrumentation — wraps tool execute() to capture telemetry.
 *
 * When a RunTracker is active, records start time, params, result/error,
 * and duration for each tool call. When no tracker is active, passes
 * through to the original execute unchanged.
 *
 * Truncates params to 2KB and results to 1KB to keep run records bounded.
 */
import type { ToolResult } from "../types.js";
export declare function truncate(value: unknown, maxLength: number): string | undefined;
/**
 * Wraps a tool's execute method to capture telemetry for the active RunTracker.
 * Returns the same tool shape with instrumented execute.
 */
export declare function instrumentTool<T extends {
    name: string;
    execute: (...args: any[]) => Promise<ToolResult>;
}>(tool: T): T;
