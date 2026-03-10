import type { PluginLogger } from "./server-client.js";
import type { HookClientConfig } from "./hook-client.js";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
export declare class SuggestionPusher {
    private hookConfig;
    private suggestionsPath;
    private api;
    private logger;
    constructor(hookConfig: HookClientConfig, suggestionsPath: string, api: OpenClawPluginApi, logger: PluginLogger);
    push(): Promise<void>;
    private resolvePushTargets;
}
//# sourceMappingURL=push-suggestions.d.ts.map