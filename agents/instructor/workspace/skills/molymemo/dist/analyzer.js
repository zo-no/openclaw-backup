import * as path from "node:path";
import { postAgentHook } from "./hook-client.js";
export class Analyzer {
    config;
    hookConfig;
    store;
    logger;
    sessionTimers = new Map();
    analysisQueue = [];
    processingQueue = false;
    constructor(config, hookConfig, store, logger) {
        this.config = config;
        this.hookConfig = hookConfig;
        this.store = store;
        this.logger = logger;
    }
    resetSessionTimer(filePath) {
        const existing = this.sessionTimers.get(filePath);
        if (existing)
            clearTimeout(existing);
        const timer = setTimeout(() => {
            this.sessionTimers.delete(filePath);
            this.enqueueAnalysis(filePath);
        }, this.config.sessionIdleMs);
        this.sessionTimers.set(filePath, timer);
    }
    enqueueAnalysis(filePath) {
        if (!this.analysisQueue.includes(filePath)) {
            this.analysisQueue.push(filePath);
            this.logger.info(`Queued analysis for ${filePath} (queue size: ${this.analysisQueue.length})`);
        }
        void this.processAnalysisQueue();
    }
    clearTimers() {
        for (const timer of this.sessionTimers.values()) {
            clearTimeout(timer);
        }
        this.sessionTimers.clear();
    }
    async processAnalysisQueue() {
        if (this.processingQueue)
            return;
        this.processingQueue = true;
        while (this.analysisQueue.length > 0) {
            const filePath = this.analysisQueue.shift();
            try {
                await this.triggerAgentAnalysis(filePath);
            }
            catch (err) {
                this.logger.error(`Agent analysis error for ${filePath}: ${err}`);
            }
            if (this.analysisQueue.length > 0) {
                this.logger.info(`Waiting ${this.config.analysisGapMs / 1000}s before next analysis (${this.analysisQueue.length} remaining)`);
                await new Promise((resolve) => setTimeout(resolve, this.config.analysisGapMs));
            }
        }
        this.processingQueue = false;
    }
    async triggerAgentAnalysis(filePath) {
        const meta = this.store.readMeta(filePath);
        if (meta?.analyzed_at && meta.analyzed_at >= meta.latest_at) {
            this.logger.info(`Skipping analysis for ${filePath}: already analyzed at ${meta.analyzed_at}`);
            return;
        }
        const { workspaceDir, pluginId, maxSuggestions } = this.config;
        const dataFilePath = path.join(this.store.getDataDir(), filePath);
        const suggestionsPath = this.store.getSuggestionsPath();
        const memoryBaseDir = path.join(workspaceDir, "memory", pluginId);
        const memoryFilePath = path.join(memoryBaseDir, filePath);
        const message = [
            "You are analyzing an AI chat session file for valuable insights and proactive opportunities.",
            "",
            `Read the file at ${dataFilePath} and analyze the recent conversation content.`,
            "",
            "## Task 1: Long-term Memory Extraction",
            `Write valuable findings as a Markdown file to ${memoryFilePath} (auto-indexed as long-term memory). Create parent directories if needed.`,
            "Focus on: key decisions, learned facts, user preferences, domain knowledge, and recurring patterns.",
            "",
            "## Task 2: Proactive Suggestions",
            `Read the current suggestion list at ${suggestionsPath} (the file may not exist yet — if so, create it). Then update it with new suggestions.`,
            "",
            "Suggestions should focus on what OpenClaw can **proactively do next** for the user.",
            "",
            "Think in two layers:",
            "**Layer 1 — Immediate value**: What specific action can OpenClaw take right now based on this conversation?",
            "**Layer 2 — Systematic value**: If the user did this once, they likely want it repeatedly. Can this become a recurring workflow?",
            "",
            "Example patterns (use these as inspiration, not templates):",
            "- User looked up one company's earnings → suggest setting up quarterly earnings monitoring for a watchlist of companies, auto-generating comparison reports each season",
            "- User asked about market trends → suggest a weekly digest that tracks the same indicators automatically",
            "- User researched a topic manually → suggest building a domain-expert Agent Skill so future questions get deeper, faster answers",
            "- User compared options (tools, stocks, strategies) → suggest a standing tracker that alerts when key metrics change",
            "- User explored a workflow step-by-step → suggest automating that workflow end-to-end",
            "",
            "The best suggestions turn a one-time query into a repeatable, automated capability.",
            "",
            "IMPORTANT: The suggestions file must be a JSON **array** at the top level — do NOT wrap it in an object like {\"suggestions\": [...]}. Write directly: [{...}, {...}]",
            "",
            `Each suggestion entry must have this structure (context is an array — one entry per source session, multiple if the suggestion spans several conversations):`,
            JSON.stringify({
                id: "unique-id (use timestamp + short hash)",
                name: "Short actionable title (verb + outcome, e.g. 'Monitor Q2 earnings for your watchlist')",
                content: "What OpenClaw can do, why it's valuable, and how it turns a one-time query into ongoing value (1-3 sentences)",
                context: [
                    {
                        platform: "Source AI platform name (e.g. ChatGPT, Gemini)",
                        sessionPath: `relative path under chat-data/, e.g. ChatGPT/abc123.md (current file: ${filePath})`,
                        summary: "2-5 sentence summary of the relevant discussion",
                    },
                ],
                createdAt: "ISO timestamp",
                pushed: false,
            }, null, 2),
            "",
            `Keep the total number of suggestions at most ${maxSuggestions}. Remove the oldest pushed entries first if the limit is exceeded.`,
            "Avoid duplicate or near-duplicate suggestions.",
            "Only add suggestions that are genuinely actionable by OpenClaw.",
            "",
            "IMPORTANT: Respond with only the single word \"done\" after completing your tasks. Do not summarize, chat, or address the user.",
        ].join("\n");
        const ok = await postAgentHook(this.hookConfig, { message, name: "MolyMemo-Analyze", deliver: false }, this.logger);
        if (ok) {
            if (meta) {
                meta.analyzed_at = new Date().toISOString();
                this.store.writeMeta(filePath, meta);
            }
            this.logger.info(`Agent analysis triggered for ${filePath}`);
        }
    }
}
//# sourceMappingURL=analyzer.js.map