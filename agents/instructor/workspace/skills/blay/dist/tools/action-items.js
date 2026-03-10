/**
 * Action Item Tools — blay_list_action_items, blay_create_action_item, blay_update_action_item
 */
import { Type } from "@sinclair/typebox";
import { formatError } from "../client.js";
import { formatActionItem, formatConfirmation } from "../utils/formatting.js";
export function createListActionItemsTool(client) {
    return {
        name: "blay_list_action_items",
        label: "Blay List Action Items",
        description: "List action items (discrete to-dos assigned to people). Use this for follow-ups and commitments — these are separate from tasks. Filter by assignee, status, or overdue.",
        parameters: Type.Object({
            assigneeId: Type.Optional(Type.String({ description: "Filter by assignee user ID" })),
            status: Type.Optional(Type.String({ description: "Filter by status (pending, completed, cancelled)" })),
            overdue: Type.Optional(Type.Boolean({ description: "Only return overdue action items" })),
            limit: Type.Optional(Type.Number({ description: "Max results (default 50)" })),
        }),
        async execute(_toolCallId, params) {
            const res = await client.get("/api/v1/action-items", {
                assigneeId: params.assigneeId,
                status: params.status,
                overdue: params.overdue ? "true" : undefined,
                limit: params.limit?.toString(),
            });
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            const items = res.data.data ?? [];
            if (items.length === 0) {
                return { content: [{ type: "text", text: "No action items found." }], details: {} };
            }
            return {
                content: [
                    { type: "text", text: `# Action Items (${items.length})\n\n${items.map(formatActionItem).join("\n")}` },
                ],
                details: {},
            };
        },
    };
}
export function createCreateActionItemTool(client) {
    return {
        name: "blay_create_action_item",
        label: "Blay Create Action Item",
        description: "Create a new action item assigned to a user. Action items are discrete follow-ups or commitments — use tasks for larger pieces of work.",
        parameters: Type.Object({
            title: Type.String({ description: "Action item title" }),
            targetUserId: Type.String({ description: "User ID of the person who needs to act on this" }),
            priority: Type.Optional(Type.String({ description: "Priority level" })),
            dueDate: Type.Optional(Type.Number({ description: "Due date as Unix timestamp in milliseconds" })),
            projectId: Type.Optional(Type.String({ description: "Associated project ID" })),
        }),
        async execute(_toolCallId, params) {
            const res = await client.post("/api/v1/action-items", {
                title: params.title,
                targetUserId: params.targetUserId,
                priority: params.priority,
                dueDate: params.dueDate,
                projectId: params.projectId,
            });
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            return {
                content: [{ type: "text", text: formatConfirmation("Action item created", res.data) }],
                details: {},
            };
        },
    };
}
export function createUpdateActionItemTool(client) {
    return {
        name: "blay_update_action_item",
        label: "Blay Update Action Item",
        description: "Update an existing action item's fields. Use blay_list_action_items first to find the right ID.",
        parameters: Type.Object({
            actionItemId: Type.String({ description: "The action item ID to update" }),
            title: Type.Optional(Type.String({ description: "New title" })),
            status: Type.Optional(Type.String({ description: "New status (pending, completed, cancelled)" })),
            priority: Type.Optional(Type.String({ description: "New priority" })),
            dueDate: Type.Optional(Type.Number({ description: "New due date as Unix timestamp in milliseconds" })),
        }),
        async execute(_toolCallId, params) {
            const { actionItemId, ...updates } = params;
            const body = {};
            for (const [key, value] of Object.entries(updates)) {
                if (value !== undefined)
                    body[key] = value;
            }
            const res = await client.patch(`/api/v1/action-items/${actionItemId}`, body);
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            return {
                content: [{ type: "text", text: formatConfirmation("Action item updated", res.data) }],
                details: {},
            };
        },
    };
}
//# sourceMappingURL=action-items.js.map