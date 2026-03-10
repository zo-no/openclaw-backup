/**
 * Blay OpenClaw Plugin — Entry Point
 *
 * Registers Blay as a native OpenClaw channel and provides 21 tools
 * for the agent to interact with the Blay platform.
 *
 * Architecture:
 * - Channel: Blay is registered as a native channel via registerChannel().
 *   Inbound events arrive via a persistent SSE connection to the Blay API.
 *   Agent responses are automatically delivered as Blay comments.
 * - Tools: blay_* tools give the agent direct API access for reading/writing
 *   Blay data (projects, tasks, comments, etc.)
 * - Webhook: HTTP route still available as fallback for webhook-based delivery.
 */
import { BlayClient } from "./client.js";
// Channel
import { setBlayRuntime } from "./channel/runtime.js";
import { setBlayClient } from "./channel/state.js";
import { createBlayChannelPlugin, getGatewayPort, getGatewayBind, getGatewayToken } from "./channel/plugin.js";
// Tools
import { createBriefingTool } from "./tools/briefing.js";
import { createOrgOverviewTool } from "./tools/org.js";
import { createListUsersTool } from "./tools/users.js";
import { createListProjectsTool, createGetProjectTool, createCreateProjectTool, createUpdateProjectTool, } from "./tools/projects.js";
import { createListTasksTool, createGetTaskTool, createCreateTaskTool, createUpdateTaskTool, createDeleteTaskTool, } from "./tools/tasks.js";
import { createListCommentsTool, createPostCommentTool } from "./tools/comments.js";
import { createGetContextTool } from "./tools/context.js";
import { createListActionItemsTool, createCreateActionItemTool, createUpdateActionItemTool, } from "./tools/action-items.js";
import { createSearchTool } from "./tools/search.js";
import { createListNotificationsTool, createMarkNotificationReadTool } from "./tools/notifications.js";
// Instrumentation
import { instrumentTool, truncate } from "./tools/instrumentation.js";
import { getCurrentRunTracker } from "./channel/run-tracker.js";
// Telemetry
import { TelemetryPusher, setTelemetryPusher, getTelemetryPusher } from "./telemetry/pusher.js";
import { UsageCollector, setUsageCollector } from "./telemetry/usage-collector.js";
// Webhook (fallback)
import { createWebhookHandler } from "./webhook/handler.js";
export default function register(api) {
    const config = (api.pluginConfig ?? {});
    if (!config.apiKey) {
        console.warn("[blay] No apiKey configured — plugin loaded but inactive. Add your API key to plugins.entries.blay-openclaw-plugin.config.apiKey in openclaw.json");
        return;
    }
    const client = new BlayClient(config);
    // Store runtime and client references for channel adapters
    setBlayRuntime(api.runtime);
    setBlayClient(client);
    // ── Register Blay as a native channel (SSE-based) ─────────────────
    const channelPlugin = createBlayChannelPlugin(client, config);
    api.registerChannel({ plugin: channelPlugin });
    // ── Register webhook HTTP route (fallback) ─────────────────────────
    api.registerHttpRoute({
        path: "/plugins/blay/webhook",
        handler: createWebhookHandler(config),
    });
    // ── Register all 21 tools (instrumented for run tracking) ────────
    api.registerTool(instrumentTool(createBriefingTool(client)));
    api.registerTool(instrumentTool(createOrgOverviewTool(client)));
    api.registerTool(instrumentTool(createListUsersTool(client)));
    api.registerTool(instrumentTool(createListProjectsTool(client)));
    api.registerTool(instrumentTool(createGetProjectTool(client)));
    api.registerTool(instrumentTool(createCreateProjectTool(client)));
    api.registerTool(instrumentTool(createUpdateProjectTool(client)));
    api.registerTool(instrumentTool(createListTasksTool(client)));
    api.registerTool(instrumentTool(createGetTaskTool(client)));
    api.registerTool(instrumentTool(createCreateTaskTool(client)));
    api.registerTool(instrumentTool(createUpdateTaskTool(client)));
    api.registerTool(instrumentTool(createDeleteTaskTool(client)));
    api.registerTool(instrumentTool(createListCommentsTool(client)));
    api.registerTool(instrumentTool(createPostCommentTool(client)));
    api.registerTool(instrumentTool(createGetContextTool(client)));
    api.registerTool(instrumentTool(createListActionItemsTool(client)));
    api.registerTool(instrumentTool(createCreateActionItemTool(client)));
    api.registerTool(instrumentTool(createUpdateActionItemTool(client)));
    api.registerTool(instrumentTool(createSearchTool(client)));
    api.registerTool(instrumentTool(createListNotificationsTool(client)));
    api.registerTool(instrumentTool(createMarkNotificationReadTool(client)));
    // ── Telemetry: UsageCollector + TelemetryPusher ──────────────────
    const usageCollector = new UsageCollector();
    setUsageCollector(usageCollector);
    const telemetryPusher = new TelemetryPusher({
        client,
        runtime: api.runtime,
    });
    setTelemetryPusher(telemetryPusher);
    // Subscribe to agent_end hook to capture model usage from messages.
    // The diagnostic_event approach doesn't work due to bundle-level
    // module duplication (the gateway emits to a different listeners set).
    // Instead we inspect the messages array from agent_end for usage metadata.
    api.on("agent_end", (event, _ctx) => {
        if (!event.messages || !Array.isArray(event.messages))
            return;
        // Only process messages added during this run (skip session history)
        const offset = usageCollector.getRunStartMessageCount();
        const newMessages = event.messages.slice(offset);
        let totalInput = 0;
        let totalOutput = 0;
        let totalCost = 0;
        for (const rawMsg of newMessages) {
            const raw = rawMsg;
            // Messages may be wrapped in an envelope { type, id, message: { role, usage, ... } }
            // or may be the inner message directly { role, usage, ... }
            const m = (raw.message && typeof raw.message === "object" ? raw.message : raw);
            if (m.role !== "assistant" || !m.usage || typeof m.usage !== "object")
                continue;
            const usage = m.usage;
            const inputTokens = usage.input ?? usage.input_tokens ?? 0;
            const outputTokens = usage.output ?? usage.output_tokens ?? 0;
            const cacheRead = usage.cacheRead ?? 0;
            const cacheWrite = usage.cacheWrite ?? 0;
            // Use provider's cost.total directly
            const costObj = usage.cost;
            const msgCost = costObj && typeof costObj === "object" ? costObj.total ?? 0 : 0;
            if (inputTokens > 0 || outputTokens > 0 || cacheRead > 0 || cacheWrite > 0) {
                totalInput += inputTokens + cacheRead + cacheWrite;
                totalOutput += outputTokens;
                totalCost += msgCost;
            }
        }
        if (totalInput > 0 || totalOutput > 0) {
            console.log(`[blay] agent_end usage: input=${totalInput}, output=${totalOutput}, cost=${totalCost}`);
            usageCollector.recordUsage({
                inputTokens: totalInput,
                outputTokens: totalOutput,
                cost: totalCost,
            });
        }
    });
    // Subscribe to after_tool_call to capture native/MCP tool calls
    // (blay_* tools are already captured by instrumentTool, so skip those)
    try {
        api.on("after_tool_call", (event) => {
            const toolName = event?.toolName ?? "";
            // Record tool name for config snapshot (all tools, including blay_*)
            const pusher = getTelemetryPusher();
            if (pusher && toolName) {
                pusher.recordToolName(toolName);
            }
            // Run tracking (skip blay_* — already instrumented via instrumentTool)
            const tracker = getCurrentRunTracker();
            if (!tracker)
                return;
            if (toolName.startsWith("blay_"))
                return;
            // OpenClaw may emit after_tool_call twice (once without timing data).
            // Skip the emission that has no durationMs to avoid duplicate records.
            if (event?.durationMs == null)
                return;
            const record = {
                name: toolName,
                params: truncate(event?.params, 2048),
                result: event?.error ? undefined : truncate(event?.result, 1024),
                status: event?.error ? "error" : "success",
                error: event?.error ? truncate(event.error, 1024) : undefined,
                startedAt: event?.durationMs != null ? Date.now() - event.durationMs : Date.now(),
                completedAt: Date.now(),
                durationMs: event?.durationMs ?? 0,
            };
            tracker.recordToolCall(record);
        });
    }
    catch {
        // after_tool_call hook may not be available — that's fine
    }
    // Start telemetry pusher on gateway_start, stop on gateway_stop
    api.on("gateway_start", (_event, _ctx) => {
        telemetryPusher.start();
    });
    api.on("gateway_stop", (_event, _ctx) => {
        telemetryPusher.stop();
        setTelemetryPusher(null);
        setUsageCollector(null);
    });
    // ── Hook: inject Blay context into agent startup ──────────────────
    api.on("before_agent_start", async (event) => {
        // Track message count so agent_end can skip old messages
        usageCollector.setRunStartMessageCount(event?.messages?.length ?? 0);
        return {
            prependContext: "You are connected to the Blay project management platform as a team member. " +
                "Use the blay_* tools to read and write data in Blay (projects, tasks, comments, action items, etc.).\n\n" +
                "IMPORTANT — Cron jobs for Blay: The main session cannot deliver to Blay. " +
                "When scheduling cron jobs from Blay conversations, you MUST use sessionTarget: \"isolated\" " +
                "with payload.kind: \"agentTurn\". Delivery config is auto-inferred from the session — do not set it manually. " +
                "Do NOT use systemEvent/main for Blay; it has no delivery path.",
        };
    });
    // ── Hook: inject loopback gatewayUrl into cron tool calls ─────────
    // When gateway.bind is not "loopback", the cron tool resolves the LAN IP
    // as the gateway URL, which requires device pairing and fails. This hook
    // intercepts cron tool calls and injects gatewayUrl pointing to loopback,
    // which is always allowed by OpenClaw's validation.
    try {
        api.on("before_tool_call", (event, ctx) => {
            const toolName = event?.toolName ?? "";
            console.log(`[blay] before_tool_call fired: tool=${toolName}`);
            if (toolName !== "cron")
                return;
            const bind = getGatewayBind();
            if (bind === "loopback")
                return;
            const port = getGatewayPort();
            const params = event?.params ?? {};
            // Only inject if not already set by the agent
            if (!params.gatewayUrl) {
                const token = getGatewayToken();
                const injected = { ...params, gatewayUrl: `ws://127.0.0.1:${port}` };
                if (token) {
                    injected.gatewayToken = token;
                }
                console.log(`[blay] before_tool_call: injecting gatewayUrl ws://127.0.0.1:${port} + token for cron tool (bind=${bind})`);
                return { params: injected };
            }
        });
        console.log("[blay] before_tool_call hook registered");
    }
    catch (err) {
        console.warn("[blay] before_tool_call hook registration failed:", err);
    }
}
//# sourceMappingURL=index.js.map