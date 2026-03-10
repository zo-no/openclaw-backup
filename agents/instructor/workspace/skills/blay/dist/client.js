/**
 * HTTP client for the Blay REST API.
 *
 * Class-based wrapper around fetch with Bearer token auth.
 * All tools use this to call the API.
 */
export const DEFAULT_BASE_URL = "https://api.blay.io";
export class BlayClient {
    baseUrl;
    apiKey;
    constructor(config) {
        this.baseUrl = (config.apiUrl ?? DEFAULT_BASE_URL).replace(/\/$/, "");
        this.apiKey = config.apiKey;
    }
    headers() {
        return {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
        };
    }
    async fetchWithTimeout(url, init, timeoutMs = 15_000) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            return await fetch(url, { ...init, signal: controller.signal });
        }
        finally {
            clearTimeout(timer);
        }
    }
    async get(path, params) {
        const url = new URL(`${this.baseUrl}${path}`);
        if (params) {
            for (const [key, value] of Object.entries(params)) {
                if (value !== undefined) {
                    url.searchParams.set(key, value);
                }
            }
        }
        const res = await this.fetchWithTimeout(url.toString(), {
            method: "GET",
            headers: this.headers(),
        });
        const data = (await res.json());
        return { ok: res.ok, status: res.status, data };
    }
    async post(path, body) {
        const res = await this.fetchWithTimeout(`${this.baseUrl}${path}`, {
            method: "POST",
            headers: this.headers(),
            body: body ? JSON.stringify(body) : undefined,
        });
        const data = (await res.json());
        return { ok: res.ok, status: res.status, data };
    }
    async patch(path, body) {
        const res = await this.fetchWithTimeout(`${this.baseUrl}${path}`, {
            method: "PATCH",
            headers: this.headers(),
            body: JSON.stringify(body),
        });
        const data = (await res.json());
        return { ok: res.ok, status: res.status, data };
    }
    async del(path) {
        const res = await this.fetchWithTimeout(`${this.baseUrl}${path}`, {
            method: "DELETE",
            headers: this.headers(),
        });
        const data = (await res.json());
        return { ok: res.ok, status: res.status, data };
    }
}
/**
 * Format an API error response into an actionable message for the AI.
 */
export function formatError(res) {
    const detail = res.data && typeof res.data === "object" && "message" in res.data
        ? String(res.data.message)
        : undefined;
    switch (res.status) {
        case 401:
            return "Authentication failed. The API key may be invalid or expired.";
        case 403:
            return "Permission denied. You don't have access to this resource.";
        case 404:
            return "Not found. The ID may be incorrect — use search or list tools to find the right one.";
        case 400:
        case 422:
            return `Invalid input${detail ? `: ${detail}` : ". Check the parameters and try again."}`;
        default:
            if (res.status >= 500) {
                return "Server error. Try again in a moment.";
            }
            return detail ?? `Request failed (HTTP ${res.status}).`;
    }
}
//# sourceMappingURL=client.js.map