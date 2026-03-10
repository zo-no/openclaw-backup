/**
 * Formatting utilities
 *
 * Converts API responses into concise, AI-friendly text.
 */
export function formatDate(ts) {
    if (!ts)
        return "none";
    const d = new Date(ts);
    return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}
export function formatRelativeDate(ts) {
    if (!ts)
        return "none";
    const now = Date.now();
    const diff = now - ts;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days < 0)
        return `in ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"}`;
    if (days === 0)
        return "today";
    if (days === 1)
        return "yesterday";
    if (days < 7)
        return `${days} days ago`;
    if (days < 30)
        return `${Math.floor(days / 7)} week${Math.floor(days / 7) === 1 ? "" : "s"} ago`;
    return formatDate(ts);
}
export function formatTask(task) {
    const parts = [`- **${task.name}** [${task.status}]`];
    if (task.priority)
        parts.push(`priority:${task.priority}`);
    if (task.projectName)
        parts.push(`in "${task.projectName}"`);
    if (task.ownerName)
        parts.push(`assigned to ${task.ownerName}`);
    if (task.dueDate) {
        const due = formatRelativeDate(task.dueDate);
        parts.push(`due ${due}`);
    }
    if (task.isBlocked)
        parts.push(`BLOCKED${task.blockedReason ? `: ${task.blockedReason}` : ""}`);
    parts.push(`(id: ${task.id})`);
    return parts.join(" | ");
}
export function formatActionItem(item) {
    const parts = [`- **${item.title}** [${item.status}]`];
    if (item.assigneeName)
        parts.push(`for ${item.assigneeName}`);
    if (item.dueDate)
        parts.push(`due ${formatRelativeDate(item.dueDate)}`);
    parts.push(`(id: ${item.id})`);
    return parts.join(" | ");
}
export function formatNotification(n) {
    const read = n.isRead ? "" : " [UNREAD]";
    return `- ${n.title}${read} — ${formatRelativeDate(n.createdAt)} (id: ${n.id})`;
}
export function formatUser(user) {
    const role = user.role ? ` (${user.role})` : "";
    const agent = user.isAgent ? " [agent]" : "";
    return `- ${user.name}${role}${agent} — ${user.email} (id: ${user.id})`;
}
export function formatProject(project) {
    const parts = [`- **${project.name}** [${project.status}]`];
    if (project.ownerName)
        parts.push(`owned by ${project.ownerName}`);
    if (project.taskCount !== undefined) {
        parts.push(`${project.completedTaskCount}/${project.taskCount} tasks done`);
    }
    if (project.dueDate)
        parts.push(`due ${formatRelativeDate(project.dueDate)}`);
    parts.push(`(id: ${project.id})`);
    return parts.join(" | ");
}
export function formatTaskDetail(task) {
    const sections = [];
    sections.push(`# Task: ${task.name}`);
    const meta = [];
    meta.push(`- **Status:** ${task.status}`);
    if (task.priority)
        meta.push(`- **Priority:** ${task.priority}`);
    if (task.ownerName)
        meta.push(`- **Assigned to:** ${task.ownerName}`);
    if (task.projectName)
        meta.push(`- **Project:** ${task.projectName}`);
    if (task.dueDate)
        meta.push(`- **Due:** ${formatDate(task.dueDate)} (${formatRelativeDate(task.dueDate)})`);
    if (task.createdAt)
        meta.push(`- **Created:** ${formatRelativeDate(task.createdAt)}`);
    if (task.updatedAt)
        meta.push(`- **Last updated:** ${formatRelativeDate(task.updatedAt)}`);
    if (task.isBlocked)
        meta.push(`- **BLOCKED:** ${task.blockedReason ?? "no reason given"}`);
    meta.push(`- **ID:** ${task.id}`);
    sections.push(meta.join("\n"));
    if (task.description) {
        sections.push(`## Description\n${task.description}`);
    }
    const subtasks = task.subtasks;
    if (subtasks && subtasks.length > 0) {
        sections.push(`## Subtasks (${subtasks.length})\n${subtasks.map(formatTask).join("\n")}`);
    }
    const comments = task.comments;
    if (comments && comments.length > 0) {
        const formatted = comments
            .map((c) => `**${c.authorName ?? "Unknown"}** (${formatRelativeDate(c.createdAt)}):\n${c.content}`)
            .join("\n\n---\n\n");
        sections.push(`## Comments (${comments.length})\n${formatted}`);
    }
    const resources = task.resources;
    if (resources && resources.length > 0) {
        const formatted = resources.map((r) => `- ${r.name}${r.url ? ` — ${r.url}` : ""} (id: ${r.id})`).join("\n");
        sections.push(`## Resources (${resources.length})\n${formatted}`);
    }
    const links = task.links;
    if (links && links.length > 0) {
        const formatted = links.map((l) => `- ${l.type}: **${l.targetName}** (id: ${l.targetId})`).join("\n");
        sections.push(`## Links (${links.length})\n${formatted}`);
    }
    return sections.join("\n\n");
}
export function formatProjectDetail(project) {
    const sections = [];
    sections.push(`# Project: ${project.name}`);
    const meta = [];
    meta.push(`- **Status:** ${project.status}`);
    if (project.ownerName)
        meta.push(`- **Owner:** ${project.ownerName}`);
    if (project.areaName)
        meta.push(`- **Area:** ${project.areaName}`);
    if (project.dueDate)
        meta.push(`- **Due:** ${formatDate(project.dueDate)} (${formatRelativeDate(project.dueDate)})`);
    if (project.createdAt)
        meta.push(`- **Created:** ${formatRelativeDate(project.createdAt)}`);
    if (project.taskCount !== undefined) {
        meta.push(`- **Tasks:** ${project.completedTaskCount ?? 0}/${project.taskCount} completed`);
    }
    meta.push(`- **ID:** ${project.id}`);
    sections.push(meta.join("\n"));
    if (project.description) {
        sections.push(`## Description\n${project.description}`);
    }
    const collaborators = project.collaborators;
    if (collaborators && collaborators.length > 0) {
        const formatted = collaborators.map((c) => `- ${c.name} (${c.role ?? "member"})`).join("\n");
        sections.push(`## Collaborators (${collaborators.length})\n${formatted}`);
    }
    return sections.join("\n\n");
}
export function formatContextEntity(ctx) {
    const sections = [];
    const entity = (ctx.entity ?? ctx);
    const entityType = ctx.entityType;
    if (entityType === "project") {
        sections.push(formatProjectDetail(entity));
    }
    else {
        sections.push(formatTaskDetail(entity));
    }
    const project = ctx.project;
    if (project) {
        sections.push(`## Parent Project\n${formatProject(project)}`);
    }
    const comments = ctx.recentComments;
    if (comments && comments.length > 0) {
        const formatted = comments
            .map((c) => `**${c.authorName ?? "Unknown"}** (${formatRelativeDate(c.createdAt)}):\n${c.content}`)
            .join("\n\n---\n\n");
        sections.push(`## Recent Comments (${comments.length})\n${formatted}`);
    }
    const subtasks = ctx.subtasks;
    if (subtasks && subtasks.length > 0 && !entity.subtasks) {
        sections.push(`## Subtasks (${subtasks.length})\n${subtasks.map(formatTask).join("\n")}`);
    }
    const collaborators = ctx.collaborators;
    if (collaborators && collaborators.length > 0 && !entity.collaborators) {
        const formatted = collaborators.map((c) => `- ${c.name} (${c.role ?? "member"})`).join("\n");
        sections.push(`## Collaborators (${collaborators.length})\n${formatted}`);
    }
    return sections.join("\n\n");
}
export function formatConfirmation(action, entity) {
    const parts = [`${action}: **${entity.name ?? entity.title}**`];
    if (entity.status)
        parts.push(`[${entity.status}]`);
    if (entity.id)
        parts.push(`(id: ${entity.id})`);
    return parts.join(" ");
}
//# sourceMappingURL=formatting.js.map