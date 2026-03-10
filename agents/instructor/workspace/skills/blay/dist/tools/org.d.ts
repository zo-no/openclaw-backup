/**
 * Organization Tool — blay_org_overview
 */
import type { BlayClient } from "../client.js";
import type { ToolResult } from "../types.js";
export declare function createOrgOverviewTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{}>;
    execute(): Promise<ToolResult>;
};
