/**
 * HTTP client for the Blay REST API.
 *
 * Class-based wrapper around fetch with Bearer token auth.
 * All tools use this to call the API.
 */
import type { ApiResponse, BlayPluginConfig } from "./types.js";
export declare const DEFAULT_BASE_URL = "https://api.blay.io";
export declare class BlayClient {
    private baseUrl;
    private apiKey;
    constructor(config: BlayPluginConfig);
    private headers;
    private fetchWithTimeout;
    get<T = unknown>(path: string, params?: Record<string, string | undefined>): Promise<ApiResponse<T>>;
    post<T = unknown>(path: string, body?: Record<string, unknown>): Promise<ApiResponse<T>>;
    patch<T = unknown>(path: string, body: Record<string, unknown>): Promise<ApiResponse<T>>;
    del<T = unknown>(path: string): Promise<ApiResponse<T>>;
}
/**
 * Format an API error response into an actionable message for the AI.
 */
export declare function formatError(res: ApiResponse): string;
