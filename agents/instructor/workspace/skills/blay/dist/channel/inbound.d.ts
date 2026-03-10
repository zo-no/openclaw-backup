/**
 * Inbound Handler — converts Blay events into MsgContext
 * and dispatches them through OpenClaw's native auto-reply pipeline.
 *
 * Follows the same 4-step pattern every OpenClaw channel uses
 * (Telegram, Discord, Signal, Line, IRC, etc.):
 *
 * 1. resolveAgentRoute  — determines agent ID, session key, tool/skill config
 * 2. recordInboundSession — registers the session for history and state
 * 3. createReplyPrefixOptions — sets up response prefix template context
 * 4. dispatchReplyWithBufferedBlockDispatcher — runs the agent with tools and delivers reply
 */
export interface WebhookPayload {
    event: string;
    timestamp: number;
    organization_id?: string;
    actor?: {
        id: string;
        name: string;
    };
    target?: {
        type: string;
        id: string;
        name: string;
    };
    project?: {
        name: string;
    };
    data?: Record<string, unknown>;
}
/**
 * Dispatch a Blay event through OpenClaw's native auto-reply pipeline.
 *
 * Uses the same 4-step pattern as every built-in channel:
 * 1. resolveAgentRoute → agent ID, session key, tool/skill config
 * 2. recordInboundSession → register session for history/state
 * 3. createReplyPrefixOptions → response prefix template context
 * 4. dispatchReplyWithBufferedBlockDispatcher → agent run + delivery
 */
export declare function dispatchBlayEvent(payload: WebhookPayload): Promise<boolean>;
