/**
 * Briefing Tool — blay_briefing
 *
 * Composite tool that calls multiple endpoints in parallel and
 * assembles a complete context dump in one tool call.
 */
import type { BlayClient } from "../client.js";
import type { ToolResult } from "../types.js";
export declare function createBriefingTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{}>;
    execute(): Promise<ToolResult>;
};
