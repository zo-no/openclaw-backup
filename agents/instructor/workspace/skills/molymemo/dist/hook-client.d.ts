import type { PluginLogger } from "./server-client.js";
export interface HookClientConfig {
    gatewayPort: number;
    hooksPath: string;
    hooksToken: string;
}
export interface AgentHookPayload {
    message: string;
    name: string;
    deliver: boolean;
    channel?: string;
    to?: string;
}
export declare function postAgentHook(config: HookClientConfig, payload: AgentHookPayload, logger: PluginLogger): Promise<boolean>;
//# sourceMappingURL=hook-client.d.ts.map