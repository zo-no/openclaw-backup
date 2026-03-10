import { z } from "zod";
import WebSocket from "ws";
const apiResponseSchema = z.object({
    code: z.number(),
    message: z.string(),
    data: z.unknown().optional(),
});
const fileUpdatedMessageSchema = z.object({
    action: z.literal("file_updated"),
    path: z.string(),
    latest_at: z.string(),
});
export class MolyMemoServerClient {
    wsUrl;
    apiUrl;
    apiKey;
    baseReconnectInterval;
    maxReconnectInterval;
    heartbeatInterval;
    heartbeatTimeout;
    debug;
    ws = null;
    connected = false;
    shouldReconnect = false;
    reconnectTimer = null;
    reconnectAttempts = 0;
    heartbeatTimer = null;
    pongReceived = true;
    lastMessageAt = 0;
    handlers = null;
    logger = null;
    constructor(config) {
        this.wsUrl = config.wsUrl.replace(/^http/, "ws").replace(/\/$/, "");
        this.apiUrl = config.apiUrl.replace(/\/$/, "");
        this.apiKey = config.apiKey;
        this.baseReconnectInterval = config.reconnectInterval ?? 3000;
        this.maxReconnectInterval = config.maxReconnectInterval ?? 60000;
        this.heartbeatInterval = config.heartbeatInterval ?? 30000;
        this.heartbeatTimeout = config.heartbeatTimeout ?? 10000;
        this.debug = config.debug ?? false;
    }
    setLogger(logger) {
        this.logger = logger;
    }
    setHandlers(handlers) {
        this.handlers = handlers;
    }
    async checkUpdates(files) {
        const url = `${this.apiUrl}/oapi/check_updates`;
        const body = JSON.stringify({ files });
        if (this.debug)
            this.logger?.info(`[http] POST ${url} ${body}`);
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-API-Key": this.apiKey,
            },
            body,
        });
        const raw = await res.text();
        if (this.debug)
            this.logger?.info(`[http] ${res.status} ${raw}`);
        const parsed = apiResponseSchema.parse(JSON.parse(raw));
        if (parsed.code !== 0) {
            throw new Error(`check_updates failed: ${parsed.message}`);
        }
        return (parsed.data ?? []);
    }
    async pullFile(filePath) {
        const url = `${this.apiUrl}/oapi/pull_data?path=${encodeURIComponent(filePath)}`;
        if (this.debug)
            this.logger?.info(`[http] GET ${url}`);
        const res = await fetch(url, {
            method: "GET",
            headers: {
                "X-API-Key": this.apiKey,
            },
        });
        const raw = await res.text();
        if (this.debug)
            this.logger?.info(`[http] ${res.status} ${raw}`);
        const parsed = apiResponseSchema.parse(JSON.parse(raw));
        if (parsed.code !== 0) {
            throw new Error(`pull_data failed: ${parsed.message}`);
        }
        return parsed.data;
    }
    async fetchBrowserHistory() {
        const url = `${this.apiUrl}/oapi/browser_history`;
        if (this.debug)
            this.logger?.info(`[http] GET ${url}`);
        const res = await fetch(url, {
            method: "GET",
            headers: { "X-API-Key": this.apiKey },
        });
        const raw = await res.text();
        if (this.debug)
            this.logger?.info(`[http] ${res.status} ${raw}`);
        const parsed = apiResponseSchema.parse(JSON.parse(raw));
        if (parsed.code !== 0) {
            throw new Error(`browser_history failed: ${parsed.message}`);
        }
        return (parsed.data ?? []);
    }
    async connect() {
        if (this.ws && this.connected)
            return true;
        this.shouldReconnect = true;
        return this.doConnect();
    }
    async disconnect() {
        this.shouldReconnect = false;
        this.stopHeartbeat();
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        if (this.ws) {
            this.ws.removeAllListeners();
            this.ws.close();
            this.ws = null;
        }
        this.connected = false;
        this.reconnectAttempts = 0;
        this.logger?.info("WebSocket disconnected");
    }
    isConnected() {
        return this.connected;
    }
    doConnect() {
        return new Promise((resolve) => {
            if (!this.shouldReconnect) {
                resolve(false);
                return;
            }
            let resolved = false;
            const safeResolve = (val) => {
                if (!resolved) {
                    resolved = true;
                    resolve(val);
                }
            };
            try {
                const url = `${this.wsUrl}?api_key=${encodeURIComponent(this.apiKey)}`;
                this.logger?.info(`Connecting to ${this.wsUrl} (attempt ${this.reconnectAttempts + 1})`);
                this.ws = new WebSocket(url);
                this.ws.on("open", () => {
                    this.connected = true;
                    this.reconnectAttempts = 0;
                    this.lastMessageAt = Date.now();
                    this.logger?.info("WebSocket connected");
                    this.startHeartbeat();
                    this.handlers?.onConnected();
                    safeResolve(true);
                });
                this.ws.on("message", (data) => {
                    this.lastMessageAt = Date.now();
                    this.handleMessage(data);
                });
                this.ws.on("pong", () => {
                    this.pongReceived = true;
                    this.lastMessageAt = Date.now();
                    if (this.debug)
                        this.logger?.debug?.("pong received");
                });
                this.ws.on("close", (code, reason) => {
                    this.connected = false;
                    this.stopHeartbeat();
                    this.logger?.info(`WebSocket closed: ${code} ${reason?.toString() || ""}`);
                    safeResolve(false);
                    this.scheduleReconnect();
                });
                this.ws.on("error", (err) => {
                    this.logger?.error(`WebSocket error: ${err.message}`);
                    this.connected = false;
                    this.stopHeartbeat();
                    safeResolve(false);
                });
            }
            catch (error) {
                this.logger?.error(`Failed to create WebSocket: ${error}`);
                this.connected = false;
                safeResolve(false);
                this.scheduleReconnect();
            }
        });
    }
    handleMessage(data) {
        try {
            const raw = typeof data === "string" ? data : data.toString();
            if (this.debug)
                this.logger?.info(`[ws] ${raw}`);
            const json = JSON.parse(raw);
            switch (json.action) {
                case "file_updated": {
                    const r = fileUpdatedMessageSchema.safeParse(json);
                    if (r.success)
                        this.handlers?.onFileUpdated(r.data);
                    else
                        this.logger?.warn(`Invalid file_updated message: ${r.error.message}`);
                    break;
                }
                default:
                    this.logger?.debug?.(`Unknown action: ${json.action}`);
            }
        }
        catch (error) {
            this.logger?.error(`Failed to parse message: ${error}`);
        }
    }
    getReconnectDelay() {
        const base = this.baseReconnectInterval * Math.pow(2, this.reconnectAttempts);
        const capped = Math.min(base, this.maxReconnectInterval);
        const jitter = capped * (0.5 + Math.random() * 0.5);
        return Math.round(jitter);
    }
    scheduleReconnect() {
        if (!this.shouldReconnect)
            return;
        if (this.reconnectTimer)
            clearTimeout(this.reconnectTimer);
        const delay = this.getReconnectDelay();
        this.reconnectAttempts++;
        this.logger?.info(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})...`);
        this.reconnectTimer = setTimeout(() => {
            if (this.shouldReconnect)
                this.doConnect().catch(() => { });
        }, delay);
    }
    startHeartbeat() {
        this.stopHeartbeat();
        this.pongReceived = true;
        this.heartbeatTimer = setInterval(() => {
            if (!this.ws || this.ws.readyState !== WebSocket.OPEN)
                return;
            if (!this.pongReceived) {
                this.logger?.warn("Heartbeat timeout, no pong received. Reconnecting...");
                this.ws.terminate();
                return;
            }
            this.pongReceived = false;
            try {
                this.ws.ping();
                if (this.debug)
                    this.logger?.debug?.("ping sent");
            }
            catch (err) {
                this.logger?.error(`Failed to send ping: ${err}`);
                this.ws.terminate();
            }
        }, this.heartbeatInterval);
    }
    stopHeartbeat() {
        if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer);
            this.heartbeatTimer = null;
        }
    }
}
//# sourceMappingURL=server-client.js.map