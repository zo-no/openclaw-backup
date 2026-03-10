/**
 * Minimal SSE Client for Node.js
 *
 * Connects to a Server-Sent Events endpoint using fetch streams.
 * Handles reconnection with exponential backoff.
 * No external dependencies — uses Node.js built-in fetch.
 */
export class SSEClient {
    abortController = null;
    reconnectDelay;
    maxReconnectDelay;
    currentDelay;
    running = false;
    options;
    lastEventId;
    /**
     * Generation counter — incremented on every stop(). Prevents stale
     * reconnection chains from forking when stop() + start() is called
     * while a reconnection sleep is in progress.
     */
    generation = 0;
    constructor(options) {
        this.options = options;
        this.reconnectDelay = options.reconnectDelay ?? 1000;
        this.maxReconnectDelay = options.maxReconnectDelay ?? 30000;
        this.currentDelay = this.reconnectDelay;
    }
    /**
     * Start the SSE connection. Reconnects automatically on failure.
     */
    start() {
        if (this.running)
            return;
        this.running = true;
        this.connectWithGen(this.generation);
    }
    /**
     * Stop the SSE connection permanently.
     */
    stop() {
        this.running = false;
        this.generation++; // Invalidate any pending reconnection chains
        if (this.abortController) {
            this.abortController.abort();
            this.abortController = null;
        }
    }
    async connectWithGen(gen) {
        if (!this.running || gen !== this.generation)
            return;
        this.abortController = new AbortController();
        try {
            const response = await fetch(this.options.url, {
                method: "GET",
                headers: {
                    Accept: "text/event-stream",
                    "Cache-Control": "no-cache",
                    ...this.options.headers,
                    ...(this.lastEventId ? { "Last-Event-ID": this.lastEventId } : {}),
                },
                signal: this.abortController.signal,
            });
            if (!response.ok) {
                throw new Error(`SSE connection failed: HTTP ${response.status}`);
            }
            if (!response.body) {
                throw new Error("SSE response has no body");
            }
            // Reset reconnect delay on successful connection
            this.currentDelay = this.reconnectDelay;
            this.options.onConnected?.();
            // Read the stream
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = "";
            while (this.running && gen === this.generation) {
                const { done, value } = await reader.read();
                if (done)
                    break;
                buffer += decoder.decode(value, { stream: true });
                // Parse complete SSE events from buffer
                const events = this.parseEvents(buffer);
                buffer = events.remainder;
                for (const event of events.parsed) {
                    if (event.id) {
                        this.lastEventId = event.id;
                    }
                    try {
                        this.options.onEvent(event);
                    }
                    catch (err) {
                        this.options.onError?.(err instanceof Error ? err : new Error(String(err)));
                    }
                }
            }
        }
        catch (err) {
            // Ignore abort errors (intentional disconnect)
            if (err instanceof Error && err.name === "AbortError") {
                return;
            }
            this.options.onError?.(err instanceof Error ? err : new Error(String(err)));
        }
        // Don't fire callbacks or reconnect if this generation was invalidated
        if (gen !== this.generation)
            return;
        this.options.onDisconnected?.();
        // Reconnect if still running and generation hasn't changed
        if (this.running && gen === this.generation) {
            const delay = this.currentDelay;
            this.currentDelay = Math.min(this.currentDelay * 2, this.maxReconnectDelay);
            await new Promise((resolve) => setTimeout(resolve, delay));
            this.connectWithGen(gen);
        }
    }
    /**
     * Parse SSE events from a text buffer.
     * Returns parsed events and the remaining unparsed text.
     */
    parseEvents(buffer) {
        const parsed = [];
        // SSE events are separated by double newlines
        const parts = buffer.split("\n\n");
        // The last part may be incomplete
        const remainder = parts.pop() ?? "";
        for (const part of parts) {
            const trimmed = part.trim();
            if (!trimmed)
                continue;
            let event = "";
            let data = "";
            let id;
            for (const line of trimmed.split("\n")) {
                if (line.startsWith("event: ")) {
                    event = line.slice(7);
                }
                else if (line.startsWith("data: ")) {
                    data += (data ? "\n" : "") + line.slice(6);
                }
                else if (line.startsWith("id: ")) {
                    id = line.slice(4);
                }
                else if (line.startsWith(":")) {
                    // Comment, ignore
                }
            }
            if (data || event) {
                parsed.push({ event: event || "message", data, id });
            }
        }
        return { parsed, remainder };
    }
}
//# sourceMappingURL=sse-client.js.map