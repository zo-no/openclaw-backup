/**
 * Comment Tools — blay_list_comments, blay_post_comment
 */
import { Type } from "@sinclair/typebox";
import { formatError } from "../client.js";
import { formatRelativeDate } from "../utils/formatting.js";
export function createListCommentsTool(client) {
    return {
        name: "blay_list_comments",
        label: "Blay List Comments",
        description: "List comments on a task, project, resource, or action item. Use blay_get_context instead if you also need the entity's metadata and other details in one call.",
        parameters: Type.Object({
            entityType: Type.String({ description: "Entity type: 'task', 'project', 'resource', or 'actionItem'" }),
            entityId: Type.String({ description: "The entity ID" }),
            limit: Type.Optional(Type.Number({ description: "Max comments to return (default 50)" })),
        }),
        async execute(_toolCallId, params) {
            const res = await client.get("/api/v1/comments", {
                entityType: params.entityType,
                entityId: params.entityId,
                limit: params.limit?.toString(),
            });
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            const comments = res.data.data ?? [];
            if (comments.length === 0) {
                return { content: [{ type: "text", text: "No comments found." }], details: {} };
            }
            const formatted = comments
                .map((c) => `**${c.authorName ?? "Unknown"}** (${formatRelativeDate(c.createdAt)}):\n${c.content}`)
                .join("\n\n---\n\n");
            return {
                content: [{ type: "text", text: `# Comments (${comments.length})\n\n${formatted}` }],
                details: {},
            };
        },
    };
}
export function createPostCommentTool(client) {
    return {
        name: "blay_post_comment",
        label: "Blay Post Comment",
        description: "Post a comment on a task, project, resource, or action item. Specify exactly one entity ID.",
        parameters: Type.Object({
            content: Type.String({ description: "Comment text" }),
            taskId: Type.Optional(Type.String({ description: "Task ID to comment on" })),
            projectId: Type.Optional(Type.String({ description: "Project ID to comment on" })),
            resourceId: Type.Optional(Type.String({ description: "Resource ID to comment on" })),
            actionItemId: Type.Optional(Type.String({ description: "Action item ID to comment on" })),
            isNote: Type.Optional(Type.Boolean({ description: "If true, this is a private note" })),
            mentions: Type.Optional(Type.Array(Type.String(), { description: "User IDs to mention" })),
        }),
        async execute(_toolCallId, params) {
            const body = { content: params.content };
            if (params.taskId)
                body.taskId = params.taskId;
            if (params.projectId)
                body.projectId = params.projectId;
            if (params.resourceId)
                body.resourceId = params.resourceId;
            if (params.actionItemId)
                body.actionItemId = params.actionItemId;
            if (params.isNote !== undefined)
                body.isNote = params.isNote;
            if (params.mentions)
                body.mentions = params.mentions;
            const res = await client.post("/api/v1/comments", body);
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            return {
                content: [{ type: "text", text: "Comment posted successfully." }],
                details: {},
            };
        },
    };
}
//# sourceMappingURL=comments.js.map