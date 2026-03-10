/**
 * Webhook Handler — receives inbound webhook events from Blay.
 *
 * This is now a thin HTTP handler that verifies the webhook signature
 * and forwards events to the native channel inbound pipeline.
 * All agent triggering logic is handled by OpenClaw's auto-reply system.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import type { BlayPluginConfig } from "../types.js";
export declare function createWebhookHandler(config: BlayPluginConfig): (req: IncomingMessage, res: ServerResponse) => Promise<void>;
