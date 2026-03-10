import * as fs from "node:fs";
import { postAgentHook } from "./hook-client.js";
import { getUnpushedSuggestions, markSuggestionsPushed } from "./suggestions.js";
export class SuggestionPusher {
    hookConfig;
    suggestionsPath;
    api;
    logger;
    constructor(hookConfig, suggestionsPath, api, logger) {
        this.hookConfig = hookConfig;
        this.suggestionsPath = suggestionsPath;
        this.api = api;
        this.logger = logger;
    }
    async push() {
        if (!this.hookConfig.hooksToken)
            return;
        const allSuggestions = (() => {
            try {
                const raw = fs.readFileSync(this.suggestionsPath, "utf-8");
                return JSON.parse(raw);
            }
            catch (e) {
                return `read error: ${e}`;
            }
        })();
        this.logger.info(`Push check path: ${this.suggestionsPath} | raw: ${JSON.stringify(allSuggestions).slice(0, 300)}`);
        const unpushed = getUnpushedSuggestions(this.suggestionsPath);
        if (unpushed.length === 0) {
            this.logger.info("Push check: no unpushed suggestions");
            return;
        }
        const targets = await this.resolvePushTargets();
        if (targets.length === 0) {
            this.logger.info("Push check: no paired users found on any channel");
            return;
        }
        this.logger.info(`Push check: ${unpushed.length} suggestion(s) → ${targets.length} target(s)`);
        const suggestionsJson = JSON.stringify(unpushed.map((s) => ({
            name: s.name,
            content: s.content,
            sources: (Array.isArray(s.context) ? s.context : [s.context]).map((c) => ({ platform: c.platform, summary: c.summary })),
        })), null, 2);
        const pushMessage = [
            "You are a proactive assistant delivering MolyMemo suggestions to the user.",
            "",
            "MolyMemo has analyzed the user's recent AI chat sessions and generated the following suggestions:",
            "",
            suggestionsJson,
            "",
            "Before composing your message, use the **molymemo-suggestions** skill to gather full context for each suggestion.",
            "The skill will help you read the original conversations and extract concrete details that make each suggestion specific and valuable.",
            "",
            "Then write a message to the user that:",
            "- Starts with \"📋 **MolyMemo**\"",
            "- For each suggestion: present what it is, with 1-3 concrete details from the original conversation",
            "- Ends by asking if they'd like you to act on any of them",
            "- Is written in the user's language/locale (infer from the conversation content)",
            "- Is concise — no filler, no preamble",
        ].join("\n");
        let anyOk = false;
        for (const target of targets) {
            const ok = await postAgentHook(this.hookConfig, {
                message: pushMessage,
                name: "MolyMemo-Push",
                deliver: true,
                channel: target.channel,
                to: target.to,
            }, this.logger);
            if (ok) {
                this.logger.info(`Pushed to ${target.channel}:${target.to}`);
                anyOk = true;
            }
        }
        if (anyOk) {
            markSuggestionsPushed(this.suggestionsPath, unpushed.map((s) => s.id));
            this.logger.info(`Marked ${unpushed.length} suggestion(s) as pushed`);
        }
    }
    async resolvePushTargets() {
        const targets = [];
        const channels = this.api.config.channels ?? {};
        for (const [channelId, channelCfg] of Object.entries(channels)) {
            if (channelCfg?.enabled === false)
                continue;
            try {
                const allowList = await this.api.runtime.channel.pairing.readAllowFromStore(channelId);
                for (const userId of allowList) {
                    targets.push({ channel: channelId, to: userId });
                }
            }
            catch (err) {
                this.logger.warn(`Failed to read allowFrom for ${channelId}: ${err}`);
            }
        }
        return targets;
    }
}
//# sourceMappingURL=push-suggestions.js.map