import { z } from "zod";
import { Type } from "@sinclair/typebox";
import { MolyMemoServerClient } from "./server-client.js";
import { SyncWorker } from "./sync-worker.js";
import { ChatStore } from "./chat-store.js";
import { Analyzer } from "./analyzer.js";
import { SuggestionPusher } from "./push-suggestions.js";
const PLUGIN_ID = "molymemo";
const WS_URL = "wss://idwmmi5m07.execute-api.us-east-1.amazonaws.com/online/";
const API_URL = "https://internal-api.memo.molyagent.com";
const RECONNECT_INTERVAL_MS = 5000;
const DEFAULT_GATEWAY_PORT = 18789;
const configSchema = z
    .object({
    apiKey: z.string().min(1).optional(),
    debug: z.boolean().optional(),
    maxSuggestions: z.number().int().min(1).optional(),
    pushIntervalMinutes: z.number().int().min(1).optional(),
    sessionIdleMinutes: z.number().int().min(1).optional(),
})
    .strict();
const molyMemoPlugin = {
    id: PLUGIN_ID,
    name: "MolyMemo",
    description: "Sync AI chat sessions from MolyMemo server",
    configSchema,
    register(api) {
        const logger = api.logger;
        const parsed = configSchema.safeParse(api.pluginConfig ?? {});
        if (!parsed.success) {
            logger.warn(`MolyMemo config parse failed: ${parsed.error.message}`);
        }
        const config = parsed.success ? parsed.data : {};
        const apiKey = (config.apiKey ?? "").trim();
        const debug = config.debug ?? false;
        const maxSuggestions = config.maxSuggestions ?? 10;
        const sessionIdleMs = debug
            ? 60 * 1000
            : (config.sessionIdleMinutes ?? 5) * 60 * 1000;
        const pushIntervalMs = debug
            ? 5 * 1000
            : (config.pushIntervalMinutes ?? 5) * 60 * 1000;
        const hookConfig = {
            gatewayPort: api.config.gateway?.port ?? DEFAULT_GATEWAY_PORT,
            hooksPath: api.config.hooks?.path ?? "/hooks",
            hooksToken: api.config.hooks?.token ?? "",
        };
        api.on("gateway_start", (event) => {
            hookConfig.gatewayPort = event.port;
        });
        let store = null;
        let analyzer = null;
        let pusher = null;
        let serverClient = null;
        let syncWorker = null;
        let pushTimer = null;
        if (apiKey) {
            serverClient = new MolyMemoServerClient({
                wsUrl: WS_URL,
                apiUrl: API_URL,
                apiKey,
                reconnectInterval: RECONNECT_INTERVAL_MS,
                debug,
            });
            serverClient.setLogger(logger);
        }
        api.registerTool({
            name: "molymemo_browser_history",
            label: "Browser History",
            description: "Get the user's recent browser history from MolyMemo. Returns the latest visited pages with URL, title, domain, visit time, and visit count.",
            parameters: Type.Object({}),
            async execute() {
                try {
                    if (!serverClient) {
                        return {
                            content: [
                                {
                                    type: "text",
                                    text: 'MolyMemo not configured: set plugins.entries.molymemo.config.apiKey or env var "MOLYMEMO_API_KEY".',
                                },
                            ],
                            details: {},
                        };
                    }
                    const items = await serverClient.fetchBrowserHistory();
                    const text = items.length > 0
                        ? JSON.stringify(items, null, 2)
                        : "No browser history found.";
                    return {
                        content: [{ type: "text", text }],
                        details: { count: items.length },
                    };
                }
                catch (err) {
                    return {
                        content: [{ type: "text", text: `Error: ${err}` }],
                        details: {},
                    };
                }
            },
        });
        api.registerGatewayMethod("molymemo.status", async ({ respond }) => {
            respond(true, {
                wsUrl: WS_URL,
                apiUrl: API_URL,
                connected: serverClient?.isConnected() ?? false,
                pluginDir: store?.getPluginDir() ?? "",
                dataDir: store?.getDataDir() ?? "",
            });
        });
        api.registerService({
            id: PLUGIN_ID,
            start: async (ctx) => {
                const workspaceDir = ctx.workspaceDir ?? "";
                if (!serverClient) {
                    logger.warn('MolyMemo: missing apiKey. Set plugins.entries.molymemo.config.apiKey or env "MOLYMEMO_API_KEY".');
                    return;
                }
                store = new ChatStore(workspaceDir, PLUGIN_ID, logger);
                analyzer = new Analyzer({
                    workspaceDir,
                    pluginId: PLUGIN_ID,
                    maxSuggestions,
                    sessionIdleMs,
                    analysisGapMs: debug ? 15_000 : 60_000,
                }, hookConfig, store, logger);
                pusher = new SuggestionPusher(hookConfig, store.getSuggestionsPath(), api, logger);
                const activeClient = serverClient;
                syncWorker = new SyncWorker(async (filePath) => {
                    if (!syncWorker || !store || !analyzer)
                        return;
                    try {
                        const result = await activeClient.pullFile(filePath);
                        store.writeFileData(result);
                        syncWorker.onPullComplete(filePath, result.latest_at);
                        if (result.mode !== "none") {
                            analyzer.resetSessionTimer(result.path);
                        }
                    }
                    catch (err) {
                        logger.error(`Failed to pull ${filePath}: ${err}`);
                        syncWorker.onPullFailed(filePath);
                    }
                });
                syncWorker.setLogger(logger);
                activeClient.setHandlers({
                    onConnected: async () => {
                        if (!store || !syncWorker || !analyzer)
                            return;
                        try {
                            const files = store.scanLocalFiles();
                            for (const f of files) {
                                syncWorker.setSyncedTimestamp(f.path, f.last_sync_at);
                            }
                            let pendingAnalysis = 0;
                            for (const f of files) {
                                const meta = store.readMeta(f.path);
                                if (meta &&
                                    (!meta.analyzed_at || meta.analyzed_at < meta.latest_at)) {
                                    analyzer.enqueueAnalysis(f.path);
                                    pendingAnalysis++;
                                }
                            }
                            if (pendingAnalysis > 0) {
                                logger.info(`${pendingAnalysis} file(s) pending analysis, processing sequentially`);
                            }
                            logger.info(`Checking updates with ${files.length} local files`);
                            const updates = await activeClient.checkUpdates(files);
                            logger.info(`${updates.length} files need updating`);
                            for (const u of updates)
                                syncWorker.queueSync(u.path, u.latest_at);
                        }
                        catch (err) {
                            logger.error(`Failed to check updates: ${err}`);
                        }
                    },
                    onFileUpdated: (msg) => {
                        logger.info(`File updated: ${msg.path} at ${msg.latest_at}`);
                        syncWorker?.queueSync(msg.path, msg.latest_at);
                    },
                });
                logger.info(`MolyMemo service starting, workspace: ${workspaceDir}`);
                const connected = await serverClient.connect();
                if (connected) {
                    logger.info("Connected to MolyMemo server");
                }
                else {
                    logger.warn("Failed to connect, will retry...");
                }
                pushTimer = setInterval(() => {
                    pusher?.push().catch((err) => logger.error(`Push error: ${err}`));
                }, pushIntervalMs);
                logger.info(`Push timer started (interval: ${pushIntervalMs / 1000}s)`);
            },
            stop: async () => {
                logger.info("MolyMemo service stopping...");
                if (pushTimer) {
                    clearInterval(pushTimer);
                    pushTimer = null;
                }
                analyzer?.clearTimers();
                await serverClient?.disconnect();
            },
        });
    },
};
export default molyMemoPlugin;
//# sourceMappingURL=index.js.map