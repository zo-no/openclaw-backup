/**
 * Search Tool — blay_search
 */
import { Type } from "@sinclair/typebox";
import { formatError } from "../client.js";
export function createSearchTool(client) {
    return {
        name: "blay_search",
        label: "Blay Search",
        description: "Full-text search across tasks, projects, and comments. Use this when you know part of a name or keyword but not the ID. Returns matching entities with their types and IDs. For browsing by filters, use blay_list_tasks or blay_list_projects instead.",
        parameters: Type.Object({
            query: Type.String({ description: "Search query text" }),
            entityTypes: Type.Optional(Type.String({ description: "Comma-separated entity types to search (e.g. 'task,project'). Defaults to all." })),
            limit: Type.Optional(Type.Number({ description: "Max results to return" })),
        }),
        async execute(_toolCallId, params) {
            const res = await client.get("/api/v1/search", {
                q: params.query,
                entityTypes: params.entityTypes,
                limit: params.limit?.toString(),
            });
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            const results = res.data.data ?? [];
            if (results.length === 0) {
                return {
                    content: [{ type: "text", text: `No results found for "${params.query}".` }],
                    details: {},
                };
            }
            const formatted = results
                .map((r) => {
                const parts = [`- [${r.type}] **${r.name}**`];
                if (r.projectName)
                    parts.push(`in "${r.projectName}"`);
                parts.push(`(id: ${r.id})`);
                return parts.join(" ");
            })
                .join("\n");
            return {
                content: [
                    { type: "text", text: `# Search Results for "${params.query}" (${results.length})\n\n${formatted}` },
                ],
                details: {},
            };
        },
    };
}
//# sourceMappingURL=search.js.map