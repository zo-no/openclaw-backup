/**
 * Blay Channel Plugin — registers Blay as a native OpenClaw channel.
 *
 * This allows the agent to participate in Blay conversations using
 * OpenClaw's native auto-reply pipeline. Inbound events arrive via
 * a persistent SSE connection to the Blay API, and are dispatched
 * through the same pipeline as Telegram/Discord/Slack messages.
 * Agent responses are automatically delivered as Blay comments.
 */
import { DEFAULT_BASE_URL } from "../client.js";
import { SSEClient } from "./sse-client.js";
import { dispatchBlayEvent } from "./inbound.js";
const DEFAULT_ACCOUNT_ID = "default";
// ── Module-level gateway config ──────────────────────────────────────
let _gatewayPort = 18789;
let _gatewayBind = "loopback";
let _gatewayToken = null;
export function getGatewayPort() { return _gatewayPort; }
export function getGatewayBind() { return _gatewayBind; }
export function getGatewayToken() { return _gatewayToken; }
// ── Module-level SSE singleton ────────────────────────────────────────
// Must be module-level (not closure-scoped) so that if OpenClaw's health
// monitor creates a new gateway adapter instance on restart, we can still
// stop the old SSE connection. Without this, old connections leak and
// each receives + dispatches the same events → duplicate runs.
let _sseClient = null;
// ── Module-level event dedup ─────────────────────────────────────────
// Shared across all SSE connections so events seen by a previous connection
// are not re-dispatched by a new one after restart.
const _seenEvents = new Map(); // dedupKey -> insertedAt
const DEDUP_WINDOW_MS = 10 * 60 * 1000;
// ── Sequential Event Dispatch Queue ──────────────────────────────────
// Events must be processed one at a time because:
// 1. The _currentRunTracker singleton is shared across dispatches
// 2. OpenClaw's session/history model assumes sequential processing
// 3. Concurrent agent runs can overwhelm rate limits
let _dispatchQueue = [];
let _dispatchRunning = false;
export async function enqueueDispatch(payload) {
    _dispatchQueue.push(payload);
    if (_dispatchRunning)
        return;
    _dispatchRunning = true;
    while (_dispatchQueue.length > 0) {
        const next = _dispatchQueue.shift();
        try {
            await dispatchBlayEvent(next);
        }
        catch (err) {
            console.error("[blay] SSE event dispatch error:", err);
        }
    }
    _dispatchRunning = false;
}
// ── Channel Meta ──────────────────────────────────────────────────────
const blayMeta = {
    id: "blay-openclaw-plugin",
    label: "Blay",
    selectionLabel: "Blay",
    docsPath: "/channels/blay",
    blurb: "Project management and collaboration platform",
};
// ── Config Adapter ────────────────────────────────────────────────────
function createConfigAdapter(pluginConfig) {
    return {
        listAccountIds: () => [DEFAULT_ACCOUNT_ID],
        resolveAccount: () => ({
            accountId: DEFAULT_ACCOUNT_ID,
            enabled: true,
            apiKey: pluginConfig.apiKey,
            apiUrl: pluginConfig.apiUrl ?? DEFAULT_BASE_URL,
        }),
        defaultAccountId: () => DEFAULT_ACCOUNT_ID,
        isEnabled: () => true,
        isConfigured: () => Boolean(pluginConfig.apiKey),
        describeAccount: (account) => ({
            accountId: account.accountId,
            enabled: account.enabled,
            configured: Boolean(account.apiKey),
        }),
    };
}
// ── Outbound Adapter ──────────────────────────────────────────────────
//
// Delivers agent responses as Blay comments. OpenClaw's reply pipeline
// calls sendText() after the agent produces a response.
function createOutboundAdapter(client) {
    const sendTextImpl = async (ctx) => {
        // `ctx.to` contains the target as "entityType:entityId" or just a bare entity ID
        const parts = ctx.to.split(":", 2);
        const hasPrefixedType = parts.length === 2 && ["task", "project", "resource", "actionItem"].includes(parts[0]);
        const entityType = hasPrefixedType ? parts[0] : "task";
        const entityId = hasPrefixedType ? parts[1] : ctx.to.trim();
        if (!entityId) {
            throw new Error(`[blay] Invalid outbound target "${ctx.to}" — no entity ID found`);
        }
        // Build comment body
        const body = { content: ctx.text };
        // Set the entity target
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
            throw new Error(`[blay] Failed to post comment: HTTP ${res.status}`);
        }
        return {
            channel: "blay-openclaw-plugin",
            messageId: res.data?.id ?? `blay-${Date.now()}`,
            chatId: entityId,
        };
    };
    return {
        deliveryMode: "direct",
        textChunkLimit: 10000,
        sendText: sendTextImpl,
        sendMedia: async (ctx) => {
            // Blay doesn't support media attachments — deliver as text if available
            if (ctx.text) {
                return sendTextImpl(ctx);
            }
            return {
                channel: "blay-openclaw-plugin",
                messageId: `blay-noop-${Date.now()}`,
                chatId: ctx.to.split(":", 2)[1] ?? "",
            };
        },
    };
}
function createGatewayAdapter(client, pluginConfig) {
    return {
        startAccount: async (ctx) => {
            const log = ctx.log;
            _gatewayPort = ctx.cfg.gateway?.port ?? 18789;
            _gatewayBind = ctx.cfg.gateway?.bind ?? "loopback";
            _gatewayToken = ctx.cfg.gateway?.auth?.token ?? null;
            if (_gatewayBind !== "loopback") {
                log?.warn(`Gateway bind is "${_gatewayBind}" (not loopback) — cron tool will use gatewayUrl override`);
            }
            // Stop any existing SSE client before creating a new one.
            // Uses module-level _sseClient so this works even if OpenClaw creates
            // a new gateway adapter instance on restart (fresh closure).
            if (_sseClient) {
                log?.info("Stopping existing SSE client before restart");
                _sseClient.stop();
                _sseClient = null;
            }
            // 1. Resolve agent identity and whitelist
            try {
                const meRes = await client.get("/api/v1/me");
                if (meRes.ok && meRes.data.userId) {
                    _agentUserId = meRes.data.userId;
                    _agentAllowedUserIds = meRes.data.agentAllowedUserIds ?? null;
                    log?.info(`Agent identity: "${meRes.data.name}" (${meRes.data.userId})`);
                    if (_agentAllowedUserIds && _agentAllowedUserIds.length > 0) {
                        log?.info(`User whitelist active: ${_agentAllowedUserIds.length} user(s)`);
                    }
                }
            }
            catch {
                log?.warn("Could not resolve agent identity — mention detection disabled");
            }
            // 2. Open SSE connection to the Blay event stream
            const apiUrl = (pluginConfig.apiUrl ?? DEFAULT_BASE_URL).replace(/\/$/, "");
            const sseStartedAt = Date.now();
            const sseUrl = `${apiUrl}/api/v1/events/stream?since=${sseStartedAt}`;
            _sseClient = new SSEClient({
                url: sseUrl,
                headers: {
                    Authorization: `Bearer ${pluginConfig.apiKey}`,
                },
                onEvent: (sseEvent) => {
                    // Log all SSE events for diagnostics
                    if (sseEvent.event === "heartbeat") {
                        return; // Heartbeats are too noisy
                    }
                    if (sseEvent.event === "connected") {
                        console.log(`[blay] SSE received: connected`);
                        return;
                    }
                    console.log(`[blay] SSE received event: type=${sseEvent.event} dataLen=${sseEvent.data?.length ?? 0}`);
                    // Parse the event data and enqueue for sequential dispatch
                    try {
                        const payload = JSON.parse(sseEvent.data);
                        console.log(`[blay] SSE parsed: event=${payload.event} actor=${payload.actor?.name ?? "?"} target=${payload.target?.type}:${payload.target?.id ?? "?"} ts=${payload.timestamp}`);
                        // Reject events older than this SSE connection (defense-in-depth
                        // against replay after restarts — the server filters via `since`
                        // but dedup map is cleared on restart so stale events could slip through)
                        if (payload.timestamp && payload.timestamp < sseStartedAt) {
                            console.log(`[blay] SSE filtered: event too old (${payload.timestamp} < ${sseStartedAt})`);
                            return;
                        }
                        // Deduplicate using composite key (module-level map shared across
                        // all SSE connections, survives restarts)
                        const dedupKey = `${payload.event}:${payload.target?.id ?? ""}:${payload.timestamp}`;
                        if (_seenEvents.has(dedupKey)) {
                            console.log(`[blay] SSE filtered: duplicate key ${dedupKey}`);
                            return;
                        }
                        _seenEvents.set(dedupKey, Date.now());
                        // Evict old entries to bound memory
                        const cutoff = Date.now() - DEDUP_WINDOW_MS;
                        for (const [key, insertedAt] of _seenEvents) {
                            if (insertedAt < cutoff)
                                _seenEvents.delete(key);
                        }
                        console.log(`[blay] SSE dispatching: ${payload.event} from ${payload.actor?.name ?? "unknown"}`);
                        enqueueDispatch(payload);
                    }
                    catch (err) {
                        console.error("[blay] Failed to parse SSE event:", err);
                    }
                },
                onConnected: () => {
                    log?.info("SSE event stream connected");
                },
                onDisconnected: () => {
                    log?.warn("SSE event stream disconnected — reconnecting...");
                },
                onError: (err) => {
                    log?.warn(`SSE error: ${err.message}`);
                },
                reconnectDelay: 2000,
                maxReconnectDelay: 30000,
            });
            _sseClient.start();
            log?.info("Blay channel started (SSE mode)");
            // Block until OpenClaw signals shutdown via abort.
            // OpenClaw expects startAccount to return a long-lived Promise that
            // resolves only when the channel stops. Returning early causes the
            // health monitor to think the channel crashed → restart loop.
            if (!ctx.abortSignal.aborted) {
                await new Promise((resolve) => {
                    ctx.abortSignal.addEventListener("abort", () => resolve(), { once: true });
                });
            }
            // Cleanup when abort fires
            if (_sseClient) {
                _sseClient.stop();
                _sseClient = null;
            }
            log?.info("Blay channel stopped");
        },
        stopAccount: async () => {
            if (_sseClient) {
                _sseClient.stop();
                _sseClient = null;
            }
        },
    };
}
// ── Agent Identity & Whitelist (set during gateway start) ─────────────
let _agentUserId = null;
let _agentAllowedUserIds = null;
export function getAgentUserId() {
    return _agentUserId;
}
export function getAgentAllowedUserIds() {
    return _agentAllowedUserIds;
}
// ── Plugin Factory ────────────────────────────────────────────────────
export function createBlayChannelPlugin(client, pluginConfig) {
    return {
        id: "blay-openclaw-plugin",
        meta: blayMeta,
        capabilities: {
            chatTypes: ["group"],
            media: false,
            polls: false,
            reactions: false,
            threads: false,
            nativeCommands: false,
        },
        defaults: {
            queue: {
                debounceMs: 8000, // Wait for conversation to settle before agent responds
            },
        },
        config: createConfigAdapter(pluginConfig),
        outbound: createOutboundAdapter(client),
        gateway: createGatewayAdapter(client, pluginConfig),
        messaging: {
            targetResolver: {
                hint: "Use entityType:entityId format (e.g. task:abc123, project:xyz) or just the entity ID",
                looksLikeId: (raw) => {
                    // Accept any non-empty value — Blay targets are always entity IDs
                    // (prefixed like "task:abc123" or bare IDs). No directory lookup needed.
                    return raw.trim().length > 0;
                },
            },
            normalizeTarget: (raw) => raw.trim(),
            formatTargetDisplay: (params) => {
                if (params.display)
                    return params.display;
                return params.target;
            },
        },
    };
}
//# sourceMappingURL=plugin.js.map