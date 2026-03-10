/**
 * Shared types for the Blay OpenClaw plugin.
 */
export interface BlayPluginConfig {
    apiKey: string;
    apiUrl?: string;
    webhookSecret?: string;
}
export interface ApiResponse<T = unknown> {
    ok: boolean;
    status: number;
    data: T;
}
export interface ToolResult {
    content: {
        type: "text";
        text: string;
    }[];
    details: Record<string, never>;
}
