/**
 * Notification Tools — blay_list_notifications, blay_mark_notification_read
 */
import type { BlayClient } from "../client.js";
import type { ToolResult } from "../types.js";
export declare function createListNotificationsTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        unreadOnly: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TBoolean>;
        limit: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    }>;
    execute(_toolCallId: string, params: {
        unreadOnly?: boolean;
        limit?: number;
    }): Promise<ToolResult>;
};
export declare function createMarkNotificationReadTool(client: BlayClient): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        notificationId: import("@sinclair/typebox").TString;
    }>;
    execute(_toolCallId: string, params: {
        notificationId: string;
    }): Promise<ToolResult>;
};
