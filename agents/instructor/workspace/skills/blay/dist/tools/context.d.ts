/**
 * Context Tool — blay_get_context
 */
import type { BlayClient } from "../client.js";
import type { ToolResult } from "../types.js";
export declare function createGetContextTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        entityType: import("@sinclair/typebox").TUnion<[import("@sinclair/typebox").TLiteral<"task">, import("@sinclair/typebox").TLiteral<"project">]>;
        entityId: import("@sinclair/typebox").TString;
        depth: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TUnion<[import("@sinclair/typebox").TLiteral<"shallow">, import("@sinclair/typebox").TLiteral<"standard">, import("@sinclair/typebox").TLiteral<"deep">]>>;
    }>;
    execute(_toolCallId: string, params: {
        entityType: "task" | "project";
        entityId: string;
        depth?: "shallow" | "standard" | "deep";
    }): Promise<ToolResult>;
};
