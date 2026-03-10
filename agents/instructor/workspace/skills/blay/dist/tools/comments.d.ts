/**
 * Comment Tools — blay_list_comments, blay_post_comment
 */
import type { BlayClient } from "../client.js";
import type { ToolResult } from "../types.js";
export declare function createListCommentsTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        entityType: import("@sinclair/typebox").TString;
        entityId: import("@sinclair/typebox").TString;
        limit: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    }>;
    execute(_toolCallId: string, params: {
        entityType: string;
        entityId: string;
        limit?: number;
    }): Promise<ToolResult>;
};
export declare function createPostCommentTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        content: import("@sinclair/typebox").TString;
        taskId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        projectId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        resourceId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        actionItemId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        isNote: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TBoolean>;
        mentions: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TArray<import("@sinclair/typebox").TString>>;
    }>;
    execute(_toolCallId: string, params: {
        content: string;
        taskId?: string;
        projectId?: string;
        resourceId?: string;
        actionItemId?: string;
        isNote?: boolean;
        mentions?: string[];
    }): Promise<ToolResult>;
};
