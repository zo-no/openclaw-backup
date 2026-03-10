/**
 * Project Tools — blay_list_projects, blay_get_project, blay_create_project, blay_update_project
 */
import type { BlayClient } from "../client.js";
import type { ToolResult } from "../types.js";
export declare function createListProjectsTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        status: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        areaId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    }>;
    execute(_toolCallId: string, params: {
        status?: string;
        areaId?: string;
    }): Promise<ToolResult>;
};
export declare function createGetProjectTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        projectId: import("@sinclair/typebox").TString;
    }>;
    execute(_toolCallId: string, params: {
        projectId: string;
    }): Promise<ToolResult>;
};
export declare function createCreateProjectTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        name: import("@sinclair/typebox").TString;
        description: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        status: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        ownerId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        areaId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        dueDate: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    }>;
    execute(_toolCallId: string, params: {
        name: string;
        description?: string;
        status?: string;
        ownerId?: string;
        areaId?: string;
        dueDate?: number;
    }): Promise<ToolResult>;
};
export declare function createUpdateProjectTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        projectId: import("@sinclair/typebox").TString;
        name: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        description: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        status: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        ownerId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        areaId: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        dueDate: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    }>;
    execute(_toolCallId: string, params: {
        projectId: string;
        name?: string;
        description?: string;
        status?: string;
        ownerId?: string;
        areaId?: string;
        dueDate?: number;
    }): Promise<ToolResult>;
};
