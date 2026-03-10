/**
 * Project Tools — blay_list_projects, blay_get_project, blay_create_project, blay_update_project
 */
import { Type } from "@sinclair/typebox";
import { formatError } from "../client.js";
import { formatProject, formatProjectDetail, formatConfirmation } from "../utils/formatting.js";
export function createListProjectsTool(client) {
    return {
        name: "blay_list_projects",
        label: "Blay List Projects",
        description: "List all projects you have access to. Use this to find a project ID before creating tasks or to see the full project landscape. Optionally filter by status or area.",
        parameters: Type.Object({
            status: Type.Optional(Type.String({ description: "Filter by project status (e.g. 'active', 'completed', 'on_hold')" })),
            areaId: Type.Optional(Type.String({ description: "Filter by project area ID" })),
        }),
        async execute(_toolCallId, params) {
            const res = await client.get("/api/v1/projects", {
                status: params.status,
                areaId: params.areaId,
            });
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            const projects = res.data.data ?? [];
            if (projects.length === 0) {
                return { content: [{ type: "text", text: "No projects found." }], details: {} };
            }
            return {
                content: [
                    { type: "text", text: `# Projects (${projects.length})\n\n${projects.map(formatProject).join("\n")}` },
                ],
                details: {},
            };
        },
    };
}
export function createGetProjectTool(client) {
    return {
        name: "blay_get_project",
        label: "Blay Get Project",
        description: "Get detailed information about a specific project including description, task stats, and collaborators. Use this after finding a project via blay_list_projects or blay_search.",
        parameters: Type.Object({
            projectId: Type.String({ description: "The project ID" }),
        }),
        async execute(_toolCallId, params) {
            const res = await client.get(`/api/v1/projects/${params.projectId}`);
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            return {
                content: [{ type: "text", text: formatProjectDetail(res.data) }],
                details: {},
            };
        },
    };
}
export function createCreateProjectTool(client) {
    return {
        name: "blay_create_project",
        label: "Blay Create Project",
        description: "Create a new project. Use blay_org_overview to find available area IDs if you want to assign the project to an area.",
        parameters: Type.Object({
            name: Type.String({ description: "Project name" }),
            description: Type.Optional(Type.String({ description: "Project description" })),
            status: Type.Optional(Type.String({ description: "Project status (active, on_hold, completed). Defaults to active." })),
            ownerId: Type.Optional(Type.String({ description: "Owner user ID" })),
            areaId: Type.Optional(Type.String({ description: "Project area ID" })),
            dueDate: Type.Optional(Type.Number({ description: "Due date as Unix timestamp in milliseconds" })),
        }),
        async execute(_toolCallId, params) {
            const res = await client.post("/api/v1/projects", {
                name: params.name,
                description: params.description,
                status: params.status,
                ownerId: params.ownerId,
                areaId: params.areaId,
                dueDate: params.dueDate,
            });
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            return {
                content: [{ type: "text", text: formatConfirmation("Project created", res.data) }],
                details: {},
            };
        },
    };
}
export function createUpdateProjectTool(client) {
    return {
        name: "blay_update_project",
        label: "Blay Update Project",
        description: "Update an existing project's fields. Use blay_get_project first to confirm the current state before making changes.",
        parameters: Type.Object({
            projectId: Type.String({ description: "The project ID to update" }),
            name: Type.Optional(Type.String({ description: "New project name" })),
            description: Type.Optional(Type.String({ description: "New description" })),
            status: Type.Optional(Type.String({ description: "New status (active, on_hold, completed)" })),
            ownerId: Type.Optional(Type.String({ description: "New owner user ID" })),
            areaId: Type.Optional(Type.String({ description: "New project area ID" })),
            dueDate: Type.Optional(Type.Number({ description: "New due date as Unix timestamp in milliseconds" })),
        }),
        async execute(_toolCallId, params) {
            const { projectId, ...updates } = params;
            const body = {};
            for (const [key, value] of Object.entries(updates)) {
                if (value !== undefined)
                    body[key] = value;
            }
            const res = await client.patch(`/api/v1/projects/${projectId}`, body);
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            return {
                content: [{ type: "text", text: formatConfirmation("Project updated", res.data) }],
                details: {},
            };
        },
    };
}
//# sourceMappingURL=projects.js.map