/**
 * Tool Instrumentation — wraps tool execute() to capture telemetry.
 *
 * When a RunTracker is active, records start time, params, result/error,
 * and duration for each tool call. When no tracker is active, passes
 * through to the original execute unchanged.
 *
 * Truncates params to 2KB and results to 1KB to keep run records bounded.
 */
import { getCurrentRunTracker } from "../channel/run-tracker.js";
const MAX_PARAMS_LENGTH = 2048;
const MAX_RESULT_LENGTH = 1024;
export function truncate(value, maxLength) {
    if (value === undefined || value === null)
        return undefined;
    let str;
    if (typeof value === "string") {
        str = value;
    }
    else {
        try {
            str = JSON.stringify(value);
        }
        catch {
            str = String(value);
        }
    }
    if (str.length > maxLength) {
        return str.slice(0, maxLength) + "...[truncated]";
    }
    return str;
}
/**
 * Wraps a tool's execute method to capture telemetry for the active RunTracker.
 * Returns the same tool shape with instrumented execute.
 */
export function instrumentTool(tool) {
    const originalExecute = tool.execute;
    const instrumentedExecute = async function (toolCallId, params, ...rest) {
        const tracker = getCurrentRunTracker();
        if (!tracker) {
            return originalExecute.call(this, toolCallId, params, ...rest);
        }
        const startedAt = Date.now();
        try {
            const result = await originalExecute.call(this, toolCallId, params, ...rest);
            const completedAt = Date.now();
            const resultText = result?.content?.[0]?.text;
            const record = {
                name: tool.name,
                params: truncate(params, MAX_PARAMS_LENGTH),
                result: truncate(resultText, MAX_RESULT_LENGTH),
                status: "success",
                startedAt,
                completedAt,
                durationMs: completedAt - startedAt,
            };
            tracker.recordToolCall(record);
            return result;
        }
        catch (err) {
            const completedAt = Date.now();
            const errorMessage = err instanceof Error ? err.message : String(err);
            const record = {
                name: tool.name,
                params: truncate(params, MAX_PARAMS_LENGTH),
                status: "error",
                error: truncate(errorMessage, MAX_RESULT_LENGTH),
                startedAt,
                completedAt,
                durationMs: completedAt - startedAt,
            };
            tracker.recordToolCall(record);
            throw err;
        }
    };
    return { ...tool, execute: instrumentedExecute };
}
//# sourceMappingURL=instrumentation.js.map