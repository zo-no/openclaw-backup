/**
 * Briefing Tool — blay_briefing
 *
 * Composite tool that calls multiple endpoints in parallel and
 * assembles a complete context dump in one tool call.
 */
import { Type } from "@sinclair/typebox";
import { formatError } from "../client.js";
import { formatTask, formatActionItem, formatNotification, formatUser, formatRelativeDate, } from "../utils/formatting.js";
export function createBriefingTool(client) {
    return {
        name: "blay_briefing",
        label: "Blay Briefing",
        description: "Get a complete briefing of your current work in Blay. Returns your identity, urgent/overdue items, in-progress tasks (with stale flags), backlog, recently completed work, blocked items, pending action items, unread notifications, and team summary. This is the best tool to start with when you need context about the user's work.",
        parameters: Type.Object({}),
        async execute() {
            const meRes = await client.get("/api/v1/me");
            if (!meRes.ok) {
                return {
                    content: [{ type: "text", text: `Error fetching user identity: ${formatError(meRes)}` }],
                    details: {},
                };
            }
            const me = meRes.data;
            const userId = me.userId;
            const [orgRes, inProgressRes, backlogRes, overdueRes, blockedRes, staleRes, completedRes, actionItemsRes, notificationsRes] = await Promise.all([
                client.get("/api/v1/org"),
                client.get("/api/v1/tasks", {
                    assigneeId: userId,
                    status: "in_progress",
                    limit: "20",
                }),
                client.get("/api/v1/tasks", {
                    assigneeId: userId,
                    status: "not_started",
                    limit: "20",
                }),
                client.get("/api/v1/tasks", {
                    assigneeId: userId,
                    overdue: "true",
                    limit: "20",
                }),
                client.get("/api/v1/tasks", {
                    assigneeId: userId,
                    blocked: "true",
                    limit: "20",
                }),
                client.get("/api/v1/tasks", {
                    assigneeId: userId,
                    stale: "true",
                    limit: "20",
                }),
                client.get("/api/v1/tasks", {
                    assigneeId: userId,
                    status: "completed",
                    limit: "5",
                }),
                client.get("/api/v1/action-items", {
                    assigneeId: userId,
                    status: "pending",
                    limit: "20",
                }),
                client.get("/api/v1/notifications", {
                    unreadOnly: "true",
                    limit: "20",
                }),
            ]);
            const sections = [];
            sections.push(`## You\n**${me.name}** (${me.email}) — ${me.role ?? "member"} at **${me.orgName ?? "your org"}**\nYour user ID: ${me.userId}`);
            const overdue = overdueRes.ok ? overdueRes.data.data : [];
            if (overdue.length > 0) {
                sections.push(`## Overdue Tasks (${overdue.length})\n${overdue.map(formatTask).join("\n")}`);
            }
            else {
                sections.push("## Overdue Tasks\nNone — you're all caught up!");
            }
            const blocked = blockedRes.ok ? blockedRes.data.data : [];
            if (blocked.length > 0) {
                sections.push(`## Blocked Tasks (${blocked.length})\n${blocked.map(formatTask).join("\n")}`);
            }
            const inProgress = inProgressRes.ok ? inProgressRes.data.data : [];
            const staleIds = new Set((staleRes.ok ? staleRes.data.data : []).map((t) => t.id));
            if (inProgress.length > 0) {
                const formatted = inProgress.map((t) => {
                    const line = formatTask(t);
                    if (staleIds.has(t.id)) {
                        const updated = t.updatedAt
                            ? ` (last update: ${formatRelativeDate(t.updatedAt)})`
                            : "";
                        return `${line} STALE${updated}`;
                    }
                    return line;
                });
                const staleCount = inProgress.filter((t) => staleIds.has(t.id)).length;
                const header = staleCount > 0
                    ? `## In Progress (${inProgress.length}) — ${staleCount} stale`
                    : `## In Progress (${inProgress.length})`;
                sections.push(`${header}\n${formatted.join("\n")}`);
            }
            else {
                sections.push("## In Progress\nNo tasks currently in progress.");
            }
            const backlog = backlogRes.ok ? backlogRes.data.data : [];
            if (backlog.length > 0) {
                sections.push(`## Backlog (${backlog.length})\n${backlog.map(formatTask).join("\n")}`);
            }
            const completed = completedRes.ok ? completedRes.data.data : [];
            if (completed.length > 0) {
                const formatted = completed.map((t) => {
                    const line = formatTask(t);
                    const when = t.updatedAt ? ` — completed ${formatRelativeDate(t.updatedAt)}` : "";
                    return `${line}${when}`;
                });
                sections.push(`## Recently Completed (${completed.length})\n${formatted.join("\n")}`);
            }
            const actionItems = actionItemsRes.ok ? actionItemsRes.data.data : [];
            if (actionItems.length > 0) {
                sections.push(`## Pending Action Items (${actionItems.length})\n${actionItems.map(formatActionItem).join("\n")}`);
            }
            const notifications = notificationsRes.ok ? notificationsRes.data.data : [];
            if (notifications.length > 0) {
                sections.push(`## Unread Notifications (${notifications.length})\n${notifications.map(formatNotification).join("\n")}`);
            }
            if (orgRes.ok) {
                const org = orgRes.data;
                const members = org.members ?? [];
                if (members.length > 0) {
                    sections.push(`## Team (${members.length} members)\n${members.map(formatUser).join("\n")}`);
                }
            }
            return {
                content: [{ type: "text", text: `# Blay Briefing\n\n${sections.join("\n\n")}` }],
                details: {},
            };
        },
    };
}
//# sourceMappingURL=briefing.js.map