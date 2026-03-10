/**
 * Blay OpenClaw Plugin — Entry Point
 *
 * Registers Blay as a native OpenClaw channel and provides 21 tools
 * for the agent to interact with the Blay platform.
 *
 * Architecture:
 * - Channel: Blay is registered as a native channel via registerChannel().
 *   Inbound events arrive via a persistent SSE connection to the Blay API.
 *   Agent responses are automatically delivered as Blay comments.
 * - Tools: blay_* tools give the agent direct API access for reading/writing
 *   Blay data (projects, tasks, comments, etc.)
 * - Webhook: HTTP route still available as fallback for webhook-based delivery.
 */
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
export default function register(api: OpenClawPluginApi): void;
