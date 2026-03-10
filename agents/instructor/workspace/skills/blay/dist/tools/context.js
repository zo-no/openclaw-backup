/**
 * Context Tool — blay_get_context
 */
import { Type } from "@sinclair/typebox";
import { formatError } from "../client.js";
import { formatContextEntity } from "../utils/formatting.js";
export function createGetContextTool(client) {
    return {
        name: "blay_get_context",
        label: "Blay Get Context",
        description: "Get deep assembled context for a task or project in one call. Prefer this over blay_get_task + blay_list_comments + separate calls when you need comprehensive context. Returns the entity, its project, recent comments, subtasks, resources, and collaborators depending on depth level.",
        parameters: Type.Object({
            entityType: Type.Union([Type.Literal("task"), Type.Literal("project")], { description: "Entity type" }),
            entityId: Type.String({ description: "Entity ID" }),
            depth: Type.Optional(Type.Union([Type.Literal("shallow"), Type.Literal("standard"), Type.Literal("deep")], {
                description: "Context depth: 'shallow' (metadata only), 'standard' (entity + project + recent comments, default), 'deep' (everything including subtasks, resources, links, collaborators)",
            })),
        }),
        async execute(_toolCallId, params) {
            const res = await client.get(`/api/v1/context/${params.entityType}/${params.entityId}`, { depth: params.depth });
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            return {
                content: [{ type: "text", text: formatContextEntity(res.data) }],
                details: {},
            };
        },
    };
}
//# sourceMappingURL=context.js.map