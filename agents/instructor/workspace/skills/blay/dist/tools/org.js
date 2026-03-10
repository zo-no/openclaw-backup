/**
 * Organization Tool — blay_org_overview
 */
import { Type } from "@sinclair/typebox";
import { formatError } from "../client.js";
import { formatUser } from "../utils/formatting.js";
export function createOrgOverviewTool(client) {
    return {
        name: "blay_org_overview",
        label: "Blay Org Overview",
        description: "Get organization overview including name, members, and project areas. Use this to find area IDs for creating projects, or to understand the team structure.",
        parameters: Type.Object({}),
        async execute() {
            const res = await client.get("/api/v1/org");
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            const org = res.data;
            const sections = [];
            sections.push(`# Organization: ${org.name}`);
            if (org.members?.length > 0) {
                sections.push(`## Members (${org.members.length})\n${org.members.map(formatUser).join("\n")}`);
            }
            if (org.areas?.length > 0) {
                sections.push(`## Project Areas\n${org.areas.map((a) => `- ${a.name} (id: ${a.id})`).join("\n")}`);
            }
            return { content: [{ type: "text", text: sections.join("\n\n") }], details: {} };
        },
    };
}
//# sourceMappingURL=org.js.map