/**
 * User Tool — blay_list_users
 */
import { Type } from "@sinclair/typebox";
import { formatError } from "../client.js";
import { formatUser } from "../utils/formatting.js";
export function createListUsersTool(client) {
    return {
        name: "blay_list_users",
        label: "Blay List Users",
        description: "List all members of the organization. Use this to find user IDs for assigning tasks or action items, or to see who's on the team.",
        parameters: Type.Object({}),
        async execute() {
            const res = await client.get("/api/v1/users");
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            const users = res.data.data ?? [];
            if (users.length === 0) {
                return { content: [{ type: "text", text: "No users found." }], details: {} };
            }
            return {
                content: [
                    { type: "text", text: `# Organization Members (${users.length})\n\n${users.map(formatUser).join("\n")}` },
                ],
                details: {},
            };
        },
    };
}
//# sourceMappingURL=users.js.map