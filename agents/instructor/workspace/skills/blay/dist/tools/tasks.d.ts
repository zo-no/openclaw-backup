/**
 * Task Tools — blay_list_tasks, blay_get_task, blay_create_task, blay_update_task, blay_delete_task
 */
import type { BlayClient } from "../client.js";
import type { ToolResult } from "../types.js";
export declare function createListTasksTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        projectId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        assigneeId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        status: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        priority: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        overdue: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TBoolean>;
        blocked: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TBoolean>;
        stale: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TBoolean>;
        staleDays: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
        limit: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    }>;
    execute(_toolCallId: string, params: {
        projectId?: string;
        assigneeId?: string;
        status?: string;
        priority?: string;
        overdue?: boolean;
        blocked?: boolean;
        stale?: boolean;
        staleDays?: number;
        limit?: number;
    }): Promise<ToolResult>;
};
export declare function createGetTaskTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        taskId: import("@sinclair/typebox").TString;
        includeSubtasks: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TBoolean>;
        includeComments: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TBoolean>;
        includeResources: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TBoolean>;
        includeLinks: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TBoolean>;
    }>;
    execute(_toolCallId: string, params: {
        taskId: string;
        includeSubtasks?: boolean;
        includeComments?: boolean;
        includeResources?: boolean;
        includeLinks?: boolean;
    }): Promise<ToolResult>;
};
export declare function createCreateTaskTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        name: import("@sinclair/typebox").TString;
        projectId: import("@sinclair/typebox").TString;
        status: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        priority: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        ownerId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        dueDate: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
        parentTaskId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    }>;
    execute(_toolCallId: string, params: {
        name: string;
        projectId: string;
        status?: string;
        priority?: string;
        ownerId?: string;
        dueDate?: number;
        parentTaskId?: string;
    }): Promise<ToolResult>;
};
export declare function createUpdateTaskTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        taskId: import("@sinclair/typebox").TString;
        name: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        status: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        priority: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        ownerId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        dueDate: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
        isBlocked: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TBoolean>;
        blockedReason: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    }>;
    execute(_toolCallId: string, params: {
        taskId: string;
        name?: string;
        status?: string;
        priority?: string;
        ownerId?: string;
        dueDate?: number;
        isBlocked?: boolean;
        blockedReason?: string;
    }): Promise<ToolResult>;
};
export declare function createDeleteTaskTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        taskId: import("@sinclair/typebox").TString;
    }>;
    execute(_toolCallId: string, params: {
        taskId: string;
    }): Promise<ToolResult>;
};
