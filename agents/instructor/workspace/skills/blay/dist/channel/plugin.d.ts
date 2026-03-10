/**
 * Blay Channel Plugin — registers Blay as a native OpenClaw channel.
 *
 * This allows the agent to participate in Blay conversations using
 * OpenClaw's native auto-reply pipeline. Inbound events arrive via
 * a persistent SSE connection to the Blay API, and are dispatched
 * through the same pipeline as Telegram/Discord/Slack messages.
 * Agent responses are automatically delivered as Blay comments.
 */
import type { ChannelPlugin } from "openclaw/plugin-sdk";
import type { BlayClient } from "../client.js";
import type { BlayPluginConfig } from "../types.js";
import { type WebhookPayload } from "./inbound.js";
export declare function getGatewayPort(): number;
export declare function getGatewayBind(): string;
export declare function getGatewayToken(): string | null;
export declare function enqueueDispatch(payload: WebhookPayload): Promise<void>;
/** Resolved account — minimal since Blay uses a single API key */
export interface BlayResolvedAccount {
    accountId: string;
    enabled: boolean;
    apiKey: string;
    apiUrl: string;
}
export declare function getAgentUserId(): string | null;
export declare function getAgentAllowedUserIds(): string[] | null;
export declare function createBlayChannelPlugin(client: BlayClient, pluginConfig: BlayPluginConfig): ChannelPlugin<BlayResolvedAccount>;
