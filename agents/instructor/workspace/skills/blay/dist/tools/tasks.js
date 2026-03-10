/**
 * Task Tools — blay_list_tasks, blay_get_task, blay_create_task, blay_update_task, blay_delete_task
 */
import { Type } from "@sinclair/typebox";
import { formatError } from "../client.js";
import { formatTask, formatTaskDetail, formatConfirmation } from "../utils/formatting.js";
export function createListTasksTool(client) {
    return {
        name: "blay_list_tasks",
        label: "Blay List Tasks",
        description: "List tasks with filtering. Use this to explore tasks across projects or for a specific person. For a quick overview of your own work, use blay_briefing instead. Supports filtering by project, assignee, status, priority, overdue, blocked, stale, and date ranges.",
        parameters: Type.Object({
            projectId: Type.Optional(Type.String({ description: "Filter by project ID" })),
            assigneeId: Type.Optional(Type.String({ description: "Filter by assignee user ID" })),
            status: Type.Optional(Type.String({ description: "Filter by status (not_started, in_progress, completed, blocked)" })),
            priority: Type.Optional(Type.String({ description: "Filter by priority (low, medium, high, urgent)" })),
            overdue: Type.Optional(Type.Boolean({ description: "Only return overdue tasks" })),
            blocked: Type.Optional(Type.Boolean({ description: "Only return blocked tasks" })),
            stale: Type.Optional(Type.Boolean({ description: "Only return stale tasks (no updates recently)" })),
            staleDays: Type.Optional(Type.Number({ description: "Days without update to consider stale (default 7)" })),
            limit: Type.Optional(Type.Number({ description: "Max results (default 50, max 100)" })),
        }),
        async execute(_toolCallId, params) {
            const queryParams = {
                projectId: params.projectId,
                assigneeId: params.assigneeId,
                status: params.status,
                priority: params.priority,
                overdue: params.overdue ? "true" : undefined,
                blocked: params.blocked ? "true" : undefined,
                stale: params.stale ? "true" : undefined,
                staleDays: params.staleDays?.toString(),
                limit: params.limit?.toString(),
            };
            const res = await client.get("/api/v1/tasks", queryParams);
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            const tasks = res.data.data ?? [];
            if (tasks.length === 0) {
                return { content: [{ type: "text", text: "No tasks found matching your filters." }], details: {} };
            }
            return {
                content: [
                    { type: "text", text: `# Tasks (${tasks.length})\n\n${tasks.map(formatTask).join("\n")}` },
                ],
                details: {},
            };
        },
    };
}
export function createGetTaskTool(client) {
    return {
        name: "blay_get_task",
        label: "Blay Get Task",
        description: "Get full detail on a single task including description, subtasks, comments, and resources. Use this after finding a task via blay_list_tasks, blay_search, or blay_briefing. For comprehensive context including project info in one call, prefer blay_get_context.",
        parameters: Type.Object({
            taskId: Type.String({ description: "The task ID" }),
            includeSubtasks: Type.Optional(Type.Boolean({ description: "Include subtasks" })),
            includeComments: Type.Optional(Type.Boolean({ description: "Include comments" })),
            includeResources: Type.Optional(Type.Boolean({ description: "Include attached resources" })),
            includeLinks: Type.Optional(Type.Boolean({ description: "Include task links" })),
        }),
        async execute(_toolCallId, params) {
            const res = await client.get(`/api/v1/tasks/${params.taskId}`, {
                includeSubtasks: params.includeSubtasks ? "true" : undefined,
                includeComments: params.includeComments ? "true" : undefined,
                includeResources: params.includeResources ? "true" : undefined,
                includeLinks: params.includeLinks ? "true" : undefined,
            });
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            return {
                content: [{ type: "text", text: formatTaskDetail(res.data) }],
                details: {},
            };
        },
    };
}
export function createCreateTaskTool(client) {
    return {
        name: "blay_create_task",
        label: "Blay Create Task",
        description: "Create a new task in a project. You need a project ID — use blay_list_projects to find one if the user hasn't specified it.",
        parameters: Type.Object({
            name: Type.String({ description: "Task name" }),
            projectId: Type.String({ description: "Project ID to create the task in" }),
            status: Type.Optional(Type.String({ description: "Task status (not_started, in_progress, completed, blocked)" })),
            priority: Type.Optional(Type.String({ description: "Priority (low, medium, high, urgent)" })),
            ownerId: Type.Optional(Type.String({ description: "Assignee user ID" })),
            dueDate: Type.Optional(Type.Number({ description: "Due date as Unix timestamp in milliseconds" })),
            parentTaskId: Type.Optional(Type.String({ description: "Parent task ID (creates a subtask)" })),
        }),
        async execute(_toolCallId, params) {
            const res = await client.post("/api/v1/tasks", {
                name: params.name,
                projectId: params.projectId,
                status: params.status,
                priority: params.priority,
                ownerId: params.ownerId,
                dueDate: params.dueDate,
                parentTaskId: params.parentTaskId,
            });
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            return {
                content: [{ type: "text", text: formatConfirmation("Task created", res.data) }],
                details: {},
            };
        },
    };
}
export function createUpdateTaskTool(client) {
    return {
        name: "blay_update_task",
        label: "Blay Update Task",
        description: "Update an existing task's fields. Use blay_get_task or blay_list_tasks first to confirm the current state before making changes.",
        parameters: Type.Object({
            taskId: Type.String({ description: "The task ID to update" }),
            name: Type.Optional(Type.String({ description: "New task name" })),
            status: Type.Optional(Type.String({ description: "New status (not_started, in_progress, completed, blocked)" })),
            priority: Type.Optional(Type.String({ description: "New priority (low, medium, high, urgent)" })),
            ownerId: Type.Optional(Type.String({ description: "New assignee user ID" })),
            dueDate: Type.Optional(Type.Number({ description: "New due date as Unix timestamp in milliseconds" })),
            isBlocked: Type.Optional(Type.Boolean({ description: "Whether the task is blocked" })),
            blockedReason: Type.Optional(Type.String({ description: "Reason the task is blocked" })),
        }),
        async execute(_toolCallId, params) {
            const { taskId, ...updates } = params;
            const body = {};
            for (const [key, value] of Object.entries(updates)) {
                if (value !== undefined)
                    body[key] = value;
            }
            const res = await client.patch(`/api/v1/tasks/${taskId}`, body);
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            return {
                content: [{ type: "text", text: formatConfirmation("Task updated", res.data) }],
                details: {},
            };
        },
    };
}
export function createDeleteTaskTool(client) {
    return {
        name: "blay_delete_task",
        label: "Blay Delete Task",
        description: "Permanently delete a task. This cannot be undone. Use blay_get_task first to confirm you have the right task.",
        parameters: Type.Object({
            taskId: Type.String({ description: "The task ID to delete" }),
        }),
        async execute(_toolCallId, params) {
            const res = await client.del(`/api/v1/tasks/${params.taskId}`);
            if (!res.ok) {
                return { content: [{ type: "text", text: formatError(res) }], details: {} };
            }
            return {
                content: [{ type: "text", text: `Task deleted (id: ${params.taskId}).` }],
                details: {},
            };
        },
    };
}
//# sourceMappingURL=tasks.js.map