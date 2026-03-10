import { z } from "zod";
export interface PluginLogger {
    debug?: (message: string) => void;
    info: (message: string) => void;
    warn: (message: string) => void;
    error: (message: string) => void;
}
export interface ServerConfig {
    wsUrl: string;
    apiUrl: string;
    apiKey: string;
    reconnectInterval?: number;
    maxReconnectInterval?: number;
    heartbeatInterval?: number;
    heartbeatTimeout?: number;
    debug?: boolean;
}
export interface FileInfo {
    path: string;
    last_sync_at: string;
}
export interface FileUpdate {
    path: string;
    latest_at: string;
}
export interface PullFileResult {
    path: string;
    mode: "create" | "append" | "none";
    content: string;
    latest_at: string;
    title?: string;
    url?: string;
}
declare const fileUpdatedMessageSchema: z.ZodObject<{
    action: z.ZodLiteral<"file_updated">;
    path: z.ZodString;
    latest_at: z.ZodString;
}, "strip", z.ZodTypeAny, {
    path: string;
    action: "file_updated";
    latest_at: string;
}, {
    path: string;
    action: "file_updated";
    latest_at: string;
}>;
export type FileUpdatedMessage = z.infer<typeof fileUpdatedMessageSchema>;
export interface ServerMessageHandlers {
    onConnected: () => void;
    onFileUpdated: (msg: FileUpdatedMessage) => void;
}
export declare class MolyMemoServerClient {
    private wsUrl;
    private apiUrl;
    private apiKey;
    private baseReconnectInterval;
    private maxReconnectInterval;
    private heartbeatInterval;
    private heartbeatTimeout;
    private debug;
    private ws;
    private connected;
    private shouldReconnect;
    private reconnectTimer;
    private reconnectAttempts;
    private heartbeatTimer;
    private pongReceived;
    private lastMessageAt;
    private handlers;
    private logger;
    constructor(config: ServerConfig);
    setLogger(logger: PluginLogger): void;
    setHandlers(handlers: ServerMessageHandlers): void;
    checkUpdates(files: FileInfo[]): Promise<FileUpdate[]>;
    pullFile(filePath: string): Promise<PullFileResult>;
    fetchBrowserHistory(): Promise<unknown[]>;
    connect(): Promise<boolean>;
    disconnect(): Promise<void>;
    isConnected(): boolean;
    private doConnect;
    private handleMessage;
    private getReconnectDelay;
    private scheduleReconnect;
    private startHeartbeat;
    private stopHeartbeat;
}
export {};
//# sourceMappingURL=server-client.d.ts.map