/**
 * Action Item Tools — blay_list_action_items, blay_create_action_item, blay_update_action_item
 */
import type { BlayClient } from "../client.js";
import type { ToolResult } from "../types.js";
export declare function createListActionItemsTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        assigneeId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        status: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        overdue: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TBoolean>;
        limit: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    }>;
    execute(_toolCallId: string, params: {
        assigneeId?: string;
        status?: string;
        overdue?: boolean;
        limit?: number;
    }): Promise<ToolResult>;
};
export declare function createCreateActionItemTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        title: import("@sinclair/typebox").TString;
        targetUserId: import("@sinclair/typebox").TString;
        priority: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        dueDate: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
        projectId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    }>;
    execute(_toolCallId: string, params: {
        title: string;
        targetUserId: string;
        priority?: string;
        dueDate?: number;
        projectId?: string;
    }): Promise<ToolResult>;
};
export declare function createUpdateActionItemTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        actionItemId: import("@sinclair/typebox").TString;
        title: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        status: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        priority: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        dueDate: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    }>;
    execute(_toolCallId: string, params: {
        actionItemId: string;
        title?: string;
        status?: string;
        priority?: string;
        dueDate?: number;
    }): Promise<ToolResult>;
};
