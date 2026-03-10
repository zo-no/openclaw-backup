/**
 * User Tool — blay_list_users
 */
import type { BlayClient } from "../client.js";
import type { ToolResult } from "../types.js";
export declare function createListUsersTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{}>;
    execute(): Promise<ToolResult>;
};
