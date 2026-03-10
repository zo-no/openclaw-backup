import type { PluginLogger } from "./server-client.js";
import type { HookClientConfig } from "./hook-client.js";
import type { ChatStore } from "./chat-store.js";
export interface AnalyzerConfig {
    workspaceDir: string;
    pluginId: string;
    maxSuggestions: number;
    sessionIdleMs: number;
    analysisGapMs: number;
}
export declare class Analyzer {
    private config;
    private hookConfig;
    private store;
    private logger;
    private sessionTimers;
    private analysisQueue;
    private processingQueue;
    constructor(config: AnalyzerConfig, hookConfig: HookClientConfig, store: ChatStore, logger: PluginLogger);
    resetSessionTimer(filePath: string): void;
    enqueueAnalysis(filePath: string): void;
    clearTimers(): void;
    private processAnalysisQueue;
    private triggerAgentAnalysis;
}
//# sourceMappingURL=analyzer.d.ts.map