/**
 * Inbound Handler — converts Blay events into MsgContext
 * and dispatches them through OpenClaw's native auto-reply pipeline.
 *
 * Follows the same 4-step pattern every OpenClaw channel uses
 * (Telegram, Discord, Signal, Line, IRC, etc.):
 *
 * 1. resolveAgentRoute  — determines agent ID, session key, tool/skill config
 * 2. recordInboundSession — registers the session for history and state
 * 3. createReplyPrefixOptions — sets up response prefix template context
 * 4. dispatchReplyWithBufferedBlockDispatcher — runs the agent with tools and delivers reply
 */
import { createReplyPrefixOptions } from "openclaw/plugin-sdk";
import { getBlayRuntime } from "./runtime.js";
import { getBlayClient } from "./state.js";
import { getAgentUserId, getAgentAllowedUserIds } from "./plugin.js";
import { RunTracker, setCurrentRunTracker } from "./run-tracker.js";
/**
 * Determine if this event should trigger the agent and build the message context.
 * Returns null if the agent should ignore the event.
 */
function buildInboundContext(payload) {
    const agentUserId = getAgentUserId();
    if (!agentUserId) {
        console.warn("[blay] agentUserId not resolved — dropping event (agent identity not yet available)");
        return null;
    }
    // Never trigger on the agent's own actions
    if (payload.actor?.id === agentUserId)
        return null;
    // Whitelist filter (defense-in-depth — server already filters)
    // null = no whitelist (respond to everyone)
    // [] = explicitly empty (respond to no one)
    // [...ids] = respond only to these users
    // System events (no actor) pass through
    const allowedUserIds = getAgentAllowedUserIds();
    if (Array.isArray(allowedUserIds) && payload.actor?.id) {
        if (!allowedUserIds.includes(payload.actor.id))
            return null;
    }
    const actorName = payload.actor?.name ?? "Someone";
    const actorId = payload.actor?.id ?? "unknown";
    const targetName = payload.target?.name ?? "an item";
    const targetType = payload.target?.type ?? "item";
    const targetId = payload.target?.id;
    const projectName = payload.project?.name;
    const content = payload.data?.content;
    const commentId = payload.data?.commentId;
    const mentions = payload.data?.mentions;
    const isMentioned = mentions?.includes(agentUserId) ?? false;
    const location = projectName
        ? `on ${targetType} "${targetName}" in project "${projectName}"`
        : `on ${targetType} "${targetName}"`;
    // Delivery routing context — passed as UntrustedContext so OpenClaw renders
    // it in a distinct metadata section. The agent needs these values to configure
    // cron jobs and other scheduled actions that deliver back to Blay.
    const deliveryTo = targetId ? `${targetType}:${targetId}` : undefined;
    const untrustedContext = [];
    if (deliveryTo) {
        untrustedContext.push(`delivery_channel: blay-openclaw-plugin`);
        untrustedContext.push(`delivery_to: ${deliveryTo}`);
    }
    // ── Comments ──────────────────────────────────────────────────────
    if (payload.event === "comment_created") {
        // Task comment relevance filter: only trigger on tasks where agent is
        // mentioned, is the task owner, or is subscribed (watching).
        // Project-level comments flow through unchanged.
        if (targetType === "task") {
            const relevance = payload.data?._relevance;
            const isRelevant = isMentioned ||
                relevance?.isTaskOwner === true ||
                relevance?.isSubscribed === true;
            if (!isRelevant)
                return null;
        }
        let bodyForAgent;
        if (isMentioned) {
            bodyForAgent = content
                ? `${actorName} @mentioned you ${location}: "${content}"`
                : `${actorName} @mentioned you ${location}.`;
        }
        else {
            bodyForAgent = content
                ? `${actorName} said ${location}: "${content}"`
                : `${actorName} posted a message ${location}`;
        }
        return {
            Body: content ?? "",
            BodyForAgent: bodyForAgent,
            CommandBody: content ?? "",
            BodyForCommands: content ?? "",
            From: actorId,
            To: targetId ? `${targetType}:${targetId}` : undefined,
            SenderName: actorName,
            SenderId: actorId,
            MessageSid: commentId ?? `blay-${payload.timestamp}`,
            SessionKey: targetId ? `blay-${targetId}` : "blay-general",
            Provider: "blay-openclaw-plugin",
            Surface: "blay-openclaw-plugin",
            ChatType: "group",
            GroupChannel: "blay-openclaw-plugin",
            ConversationLabel: projectName ? `${projectName} / ${targetName}` : targetName,
            WasMentioned: isMentioned,
            UntrustedContext: untrustedContext,
            CommandAuthorized: true,
            Timestamp: payload.timestamp,
            OriginatingChannel: "blay-openclaw-plugin",
            OriginatingTo: targetId ? `${targetType}:${targetId}` : undefined,
            AccountId: "default",
        };
    }
    // ── Task assignments ──────────────────────────────────────────────
    if (payload.event === "task_assignee_changed") {
        const newAssignee = payload.data?.newValue;
        if (newAssignee === agentUserId) {
            const bodyForAgent = [
                `${actorName} assigned you to ${targetType} "${targetName}"`,
                projectName ? `in project "${projectName}".` : ".",
                targetId ? `\nTask ID: ${targetId}` : "",
            ].filter(Boolean).join(" ");
            return {
                Body: `Assigned to: ${targetName}`,
                BodyForAgent: bodyForAgent,
                CommandBody: `Assigned to: ${targetName}`,
                BodyForCommands: `Assigned to: ${targetName}`,
                From: actorId,
                To: targetId ? `task:${targetId}` : undefined,
                SenderName: actorName,
                SenderId: actorId,
                MessageSid: `blay-assign-${payload.timestamp}`,
                SessionKey: targetId ? `blay-${targetId}` : "blay-general",
                Provider: "blay-openclaw-plugin",
                Surface: "blay-openclaw-plugin",
                ChatType: "group",
                GroupChannel: "blay-openclaw-plugin",
                ConversationLabel: projectName ? `${projectName} / ${targetName}` : targetName,
                WasMentioned: true,
                UntrustedContext: untrustedContext,
                CommandAuthorized: true,
                Timestamp: payload.timestamp,
                OriginatingChannel: "blay-openclaw-plugin",
                OriginatingTo: targetId ? `task:${targetId}` : undefined,
                AccountId: "default",
            };
        }
    }
    // ── Action item assignments ───────────────────────────────────────
    if (payload.event === "action_item_assigned") {
        const assignee = payload.data?.assigneeId;
        if (assignee === agentUserId) {
            const bodyForAgent = [
                `${actorName} assigned you an action item: "${targetName}"`,
                projectName ? `in project "${projectName}".` : ".",
            ].filter(Boolean).join(" ");
            return {
                Body: `Action item assigned: ${targetName}`,
                BodyForAgent: bodyForAgent,
                CommandBody: `Action item assigned: ${targetName}`,
                BodyForCommands: `Action item assigned: ${targetName}`,
                From: actorId,
                To: targetId ? `actionItem:${targetId}` : undefined,
                SenderName: actorName,
                SenderId: actorId,
                MessageSid: `blay-action-${payload.timestamp}`,
                SessionKey: targetId ? `blay-${targetId}` : "blay-general",
                Provider: "blay-openclaw-plugin",
                Surface: "blay-openclaw-plugin",
                ChatType: "group",
                GroupChannel: "blay-openclaw-plugin",
                ConversationLabel: projectName ? `${projectName} / ${targetName}` : targetName,
                WasMentioned: true,
                UntrustedContext: untrustedContext,
                CommandAuthorized: true,
                Timestamp: payload.timestamp,
                OriginatingChannel: "blay-openclaw-plugin",
                OriginatingTo: targetId ? `actionItem:${targetId}` : undefined,
                AccountId: "default",
            };
        }
    }
    return null;
}
/**
 * Post a comment to Blay via the API client.
 * Returns the comment ID if successful, null otherwise.
 */
async function postComment(to, text) {
    const client = getBlayClient();
    if (!client) {
        console.error("[blay] No client available for outbound delivery");
        return null;
    }
    const [entityType, entityId] = to.split(":", 2);
    if (!entityType || !entityId) {
        console.error(`[blay] Invalid target "${to}"`);
        return null;
    }
    const body = { content: text };
    if (entityType === "task")
        body.taskId = entityId;
    else if (entityType === "project")
        body.projectId = entityId;
    else if (entityType === "resource")
        body.resourceId = entityId;
    else if (entityType === "actionItem")
        body.actionItemId = entityId;
    else
        body.taskId = entityId;
    const res = await client.post("/api/v1/comments", body);
    if (!res.ok) {
        console.error(`[blay] Failed to post comment: HTTP ${res.status}`);
        return null;
    }
    return res.data?.id ?? null;
}
/**
 * Dispatch a Blay event through OpenClaw's native auto-reply pipeline.
 *
 * Uses the same 4-step pattern as every built-in channel:
 * 1. resolveAgentRoute → agent ID, session key, tool/skill config
 * 2. recordInboundSession → register session for history/state
 * 3. createReplyPrefixOptions → response prefix template context
 * 4. dispatchReplyWithBufferedBlockDispatcher → agent run + delivery
 */
export async function dispatchBlayEvent(payload) {
    const ctx = buildInboundContext(payload);
    if (!ctx)
        return false;
    console.log(`[blay] dispatching event: ${payload.event} from ${payload.actor?.name ?? "unknown"}`);
    const runtime = getBlayRuntime();
    const cfg = await runtime.config.loadConfig();
    // ── Create RunTracker for this event ─────────────────────────────
    const client = getBlayClient();
    let tracker = null;
    if (!client) {
        console.warn("[blay] getBlayClient() returned null — run tracking disabled");
    }
    if (client) {
        const targetType = payload.target?.type;
        const targetId = payload.target?.id;
        tracker = new RunTracker(client, {
            triggerEvent: payload.event,
            triggerActorId: payload.actor?.id,
            triggerActorName: payload.actor?.name,
            entityType: targetType,
            entityId: targetId,
        });
        await tracker.start();
        setCurrentRunTracker(tracker);
    }
    try {
        // 1. Resolve agent route
        const peerId = ctx.To?.split(":")[1] ?? ctx.SessionKey;
        const route = runtime.channel.routing.resolveAgentRoute({
            cfg,
            channel: "blay-openclaw-plugin",
            accountId: "default",
            peer: { kind: "group", id: peerId },
        });
        ctx.SessionKey = route.sessionKey;
        // 2. Record inbound session
        const storePath = runtime.channel.session.resolveStorePath(undefined, {
            agentId: route.agentId,
        });
        await runtime.channel.session.recordInboundSession({
            storePath,
            sessionKey: route.sessionKey,
            ctx,
            createIfMissing: true,
            updateLastRoute: {
                sessionKey: route.sessionKey,
                channel: "blay-openclaw-plugin",
                to: ctx.To ?? "",
                accountId: "default",
            },
            onRecordError: (err) => {
                console.error("[blay] recordInboundSession error:", err);
            },
        });
        // 3. Create reply prefix options (same as Telegram, Signal, Line, etc.)
        const { onModelSelected, ...prefixOptions } = createReplyPrefixOptions({
            cfg,
            agentId: route.agentId,
            channel: "blay-openclaw-plugin",
            accountId: route.accountId,
        });
        // 4. Dispatch through the buffered block dispatcher
        const outboundTo = (ctx.To ?? ctx.OriginatingTo);
        let blocksSent = 0;
        await runtime.channel.reply.dispatchReplyWithBufferedBlockDispatcher({
            ctx,
            cfg,
            dispatcherOptions: {
                ...prefixOptions,
                deliver: async (replyPayload, info) => {
                    if (!replyPayload.text && !replyPayload.mediaUrl)
                        return;
                    // Skip the final roll-up if blocks were already delivered
                    if (info.kind === "final" && blocksSent > 0)
                        return;
                    if (info.kind === "block")
                        blocksSent++;
                    if (!outboundTo) {
                        console.error("[blay] No outbound target for reply");
                        return;
                    }
                    if (replyPayload.text) {
                        const commentId = await postComment(outboundTo, replyPayload.text);
                        if (commentId && tracker) {
                            tracker.recordComment(commentId);
                        }
                    }
                },
                onError: (err, info) => {
                    console.error(`[blay] dispatch error (${info.kind}):`, err);
                },
            },
            replyOptions: {
                onModelSelected,
                disableBlockStreaming: false,
            },
        });
        // ── Run completed successfully ────────────────────────────────
        if (tracker) {
            await tracker.complete();
            setCurrentRunTracker(null);
        }
        return true;
    }
    catch (err) {
        console.error("[blay] dispatch failed:", err);
        // ── Run failed ────────────────────────────────────────────────
        if (tracker) {
            await tracker.fail(err);
            setCurrentRunTracker(null);
        }
        return false;
    }
}
//# sourceMappingURL=inbound.js.map