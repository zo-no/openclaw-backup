/**
 * Minimal SSE Client for Node.js
 *
 * Connects to a Server-Sent Events endpoint using fetch streams.
 * Handles reconnection with exponential backoff.
 * No external dependencies — uses Node.js built-in fetch.
 */
export interface SSEEvent {
    event: string;
    data: string;
    id?: string;
}
export interface SSEClientOptions {
    url: string;
    headers?: Record<string, string>;
    onEvent: (event: SSEEvent) => void;
    onError?: (error: Error) => void;
    onConnected?: () => void;
    onDisconnected?: () => void;
    /** Initial reconnect delay in ms (default: 1000) */
    reconnectDelay?: number;
    /** Max reconnect delay in ms (default: 30000) */
    maxReconnectDelay?: number;
}
export declare class SSEClient {
    private abortController;
    private reconnectDelay;
    private maxReconnectDelay;
    private currentDelay;
    private running;
    private options;
    private lastEventId;
    /**
     * Generation counter — incremented on every stop(). Prevents stale
     * reconnection chains from forking when stop() + start() is called
     * while a reconnection sleep is in progress.
     */
    private generation;
    constructor(options: SSEClientOptions);
    /**
     * Start the SSE connection. Reconnects automatically on failure.
     */
    start(): void;
    /**
     * Stop the SSE connection permanently.
     */
    stop(): void;
    private connectWithGen;
    /**
     * Parse SSE events from a text buffer.
     * Returns parsed events and the remaining unparsed text.
     */
    private parseEvents;
}
