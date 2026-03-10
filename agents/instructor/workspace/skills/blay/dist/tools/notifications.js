/**
 * Notification Tools — blay_list_notifications, blay_mark_notification_read
 */
import { Type } from "@sinclair/typebox";
import { formatError } from "../client.js";
import { formatNotification } from "../utils/formatting.js";
export function createListNotificationsTool(client) {
    return {
        name: "blay_list_notifications",
        label: "Blay List Notifications",
        description: "List your notifications. Unread notifications are also included in blay_briefing — use this tool when you need to see all notifications or manage read state.",
        parameters: Type.Object({
            unreadOnly: Type.Optional(Type.Boolean({ description: "If true, only return unread notifications" })),
            limit: Type.Optional(Type.Number({ description: "Max notifications to return" })),
        }),
        async execute(_toolCallId, params) {
            const res = await client.get("/api/v1/notifications", {
                unreadOnly: params.unreadOnly ? "true" : undefined,
                limit: params.limit?.toString(),
            });
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            const notifications = res.data.data ?? [];
            if (notifications.length === 0) {
                return { content: [{ type: "text", text: "No notifications." }], details: {} };
            }
            return {
                content: [
                    { type: "text", text: `# Notifications (${notifications.length})\n\n${notifications.map(formatNotification).join("\n")}` },
                ],
                details: {},
            };
        },
    };
}
export function createMarkNotificationReadTool(client) {
    return {
        name: "blay_mark_notification_read",
        label: "Blay Mark Notification Read",
        description: "Mark a notification as read. Use blay_list_notifications to find notification IDs.",
        parameters: Type.Object({
            notificationId: Type.String({ description: "The notification ID to mark as read" }),
        }),
        async execute(_toolCallId, params) {
            const res = await client.post(`/api/v1/notifications/${params.notificationId}/read`);
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            return {
                content: [{ type: "text", text: "Notification marked as read." }],
                details: {},
            };
        },
    };
}
//# sourceMappingURL=notifications.js.map