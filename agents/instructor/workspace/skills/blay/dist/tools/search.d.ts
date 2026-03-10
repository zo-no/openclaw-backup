/**
 * Search Tool — blay_search
 */
import type { BlayClient } from "../client.js";
import type { ToolResult } from "../types.js";
export declare function createSearchTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        query: import("@sinclair/typebox").TString;
        entityTypes: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        limit: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    }>;
    execute(_toolCallId: string, params: {
        query: string;
        entityTypes?: string;
        limit?: number;
    }): Promise<ToolResult>;
};
