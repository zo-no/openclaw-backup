/**
 * TelemetryPusher — periodically pushes snapshots to the Blay API.
 *
 * Sends heartbeat data every 60 seconds including:
 * - Phase 1: connection status, uptime, run counts
 * - Phase 2: aggregate token usage (via UsageCollector)
 * - Phase 3: cron job snapshots (from cron.json)
 * - Phase 4: agent config snapshots (from runtime config)
 *
 * All pushes are fire-and-forget — telemetry failures must never
 * break agent execution.
 */
const PUSH_INTERVAL_MS = 60_000; // 60 seconds
/**
 * Convert OpenClaw's schedule object to a human-readable string.
 * OpenClaw stores schedules as objects like:
 *   { kind: "at", at: "2026-02-17T04:45:00.000Z" }
 *   { kind: "cron", cron: "0 * * * *" }
 *   { kind: "interval", intervalMs: 60000 }
 */
function formatSchedule(schedule) {
    if (typeof schedule === "string")
        return schedule;
    if (typeof schedule !== "object" || schedule === null)
        return "unknown";
    const s = schedule;
    switch (s.kind) {
        case "at":
            return `once at ${s.at ?? "unknown"}`;
        case "cron":
            return String(s.cron ?? s.expression ?? "cron");
        case "interval":
            return s.intervalMs ? `every ${Math.round(Number(s.intervalMs) / 1000)}s` : `interval: ${s.interval ?? "unknown"}`;
        default:
            return JSON.stringify(schedule);
    }
}
export class TelemetryPusher {
    client;
    runtime;
    interval = null;
    startedAt = 0;
    runsCompleted = 0;
    runsFailed = 0;
    lastConfigHash = "";
    observedTools = new Set();
    constructor(opts) {
        this.client = opts.client;
        this.runtime = opts.runtime;
    }
    /** Start periodic telemetry pushes. Called on gateway_start. */
    start() {
        this.startedAt = Date.now();
        // Push an initial snapshot immediately
        this.pushSnapshot().catch(() => { });
        // Then push every 60 seconds
        this.interval = setInterval(() => {
            this.pushSnapshot().catch(() => { });
        }, PUSH_INTERVAL_MS);
    }
    /** Stop periodic pushes. Called on gateway_stop. */
    stop() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    }
    /** Record a completed run (called from run tracker). */
    recordRunCompleted() {
        this.runsCompleted++;
    }
    /** Record a failed run (called from run tracker). */
    recordRunFailed() {
        this.runsFailed++;
    }
    /** Record an observed tool name (cumulative across the session). */
    recordToolName(name) {
        if (name)
            this.observedTools.add(name);
    }
    /** Gather all telemetry data and POST to the API. */
    async pushSnapshot() {
        try {
            const now = Date.now();
            const payload = {
                type: "heartbeat",
                timestamp: now,
                uptimeMs: now - this.startedAt,
                runsCompleted: this.runsCompleted,
                runsFailed: this.runsFailed,
            };
            // Phase 3: Read cron jobs from runtime state
            const cronJobs = await this.readCronJobs();
            if (cronJobs !== null) {
                payload.cronJobs = cronJobs;
            }
            // Phase 4: Read config (only push if changed)
            const config = await this.readConfig();
            if (config !== null) {
                payload.config = config;
            }
            // Reset counters after sending
            const sentCompleted = this.runsCompleted;
            const sentFailed = this.runsFailed;
            await this.client.post("/api/v1/agent-telemetry", payload);
            // Only reset the counts we actually sent (in case new ones arrived during POST)
            this.runsCompleted -= sentCompleted;
            this.runsFailed -= sentFailed;
        }
        catch (err) {
            // Fire-and-forget: never break the agent
            console.error("[blay] Telemetry push failed:", err);
        }
    }
    /**
     * Phase 3: Read cron state from OpenClaw's state directory.
     *
     * OpenClaw stores cron data at:
     *   <stateDir>/cron/jobs.json   — currently configured jobs ({version, jobs: [...]})
     *   <stateDir>/cron/runs/*.jsonl — per-job run history (one JSONL per job ID)
     *
     * We read both: configured jobs for current state, and recent run logs
     * for historical visibility (last entry per JSONL = most recent run).
     */
    async readCronJobs() {
        try {
            if (!this.runtime?.state?.resolveStateDir)
                return null;
            const stateDir = this.runtime.state.resolveStateDir();
            const { readFile, readdir } = await import("node:fs/promises");
            const { join } = await import("node:path");
            const cronDir = join(stateDir, "cron");
            // Read configured jobs
            const jobsPath = join(cronDir, "jobs.json");
            const raw = await readFile(jobsPath, "utf-8").catch(() => null);
            let jobs = [];
            if (raw) {
                const parsed = JSON.parse(raw);
                const jobList = Array.isArray(parsed) ? parsed : (parsed?.jobs ?? []);
                jobs = jobList.map((entry) => ({
                    id: entry.id ?? entry.jobId ?? "unknown",
                    name: entry.name ?? entry.id ?? "unnamed",
                    schedule: formatSchedule(entry.schedule ?? entry.cron ?? entry.interval ?? "unknown"),
                    lastRun: entry.lastRun ?? entry.lastRunAt ?? entry.state?.lastRunAtMs ?? undefined,
                    nextRun: entry.nextRun ?? entry.nextRunAt ?? entry.state?.nextRunAtMs ?? undefined,
                    enabled: entry.enabled !== false,
                }));
            }
            // Read recent run logs (last entry from each JSONL file)
            const recentRuns = [];
            const runsDir = join(cronDir, "runs");
            const runFiles = await readdir(runsDir).catch(() => []);
            for (const file of runFiles) {
                if (!file.endsWith(".jsonl"))
                    continue;
                try {
                    const content = await readFile(join(runsDir, file), "utf-8");
                    const lines = content.trim().split("\n").filter(Boolean);
                    if (lines.length === 0)
                        continue;
                    // Last line = most recent run entry
                    const last = JSON.parse(lines[lines.length - 1]);
                    if (last.action === "finished" || last.action === "failed") {
                        recentRuns.push({
                            jobId: last.jobId ?? file.replace(".jsonl", ""),
                            status: last.status ?? last.action ?? "unknown",
                            summary: last.summary ? String(last.summary).slice(0, 300) : undefined,
                            runAt: last.runAtMs ?? last.ts ?? undefined,
                            durationMs: last.durationMs ?? undefined,
                            nextRunAt: last.nextRunAtMs ?? undefined,
                        });
                    }
                }
                catch {
                    // Skip unparseable run files
                }
            }
            // Sort by most recent first
            recentRuns.sort((a, b) => (b.runAt ?? 0) - (a.runAt ?? 0));
            // Only return if we have something
            if (jobs.length === 0 && recentRuns.length === 0)
                return null;
            return { jobs, recentRuns: recentRuns.slice(0, 50) };
        }
        catch {
            return null;
        }
    }
    /**
     * Phase 4: Read agent config from OpenClaw runtime.
     * Returns null if config hasn't changed since last push.
     */
    async readConfig() {
        try {
            if (!this.runtime?.config?.loadConfig)
                return null;
            const config = await this.runtime.config.loadConfig();
            if (!config)
                return null;
            // ── Model resolution ──────────────────────────────────────────
            // 1. Check agents list for default/first agent
            // 2. Agent model can be string ("provider/model") or object ({ primary: "..." })
            // 3. Fall back to agents.defaults.model.primary
            let model;
            const agentsList = config.agents?.list;
            if (Array.isArray(agentsList) && agentsList.length > 0) {
                const agent = agentsList.find((a) => a.default) ?? agentsList[0];
                const agentModel = agent?.model;
                if (typeof agentModel === "string") {
                    model = agentModel;
                }
                else if (agentModel?.primary) {
                    model = String(agentModel.primary);
                }
            }
            if (!model) {
                const defaultModel = config.agents?.defaults?.model;
                if (typeof defaultModel === "string") {
                    model = defaultModel;
                }
                else if (defaultModel?.primary) {
                    model = String(defaultModel.primary);
                }
            }
            // ── Tools: config-declared merged with observed ───────────────
            const configTools = [];
            if (Array.isArray(config.tools?.allow)) {
                for (const t of config.tools.allow) {
                    if (typeof t === "string")
                        configTools.push(t);
                    else if (t?.name)
                        configTools.push(String(t.name));
                }
            }
            const allTools = Array.from(new Set([...configTools, ...this.observedTools]));
            // ── Channels: keys of config.channels, filtering defaults/disabled ─
            const channels = [];
            if (config.channels && typeof config.channels === "object") {
                for (const [key, value] of Object.entries(config.channels)) {
                    if (key === "defaults")
                        continue;
                    if (value && typeof value === "object" && value.enabled === false)
                        continue;
                    channels.push(key);
                }
            }
            // ── Skills: entries where enabled !== false, enriched with SKILL.md ─
            const skills = [];
            const skillEntries = config.skills?.entries;
            if (skillEntries && typeof skillEntries === "object") {
                const enabledSkillNames = [];
                for (const [key, value] of Object.entries(skillEntries)) {
                    if (value && typeof value === "object" && value.enabled === false)
                        continue;
                    enabledSkillNames.push(key);
                }
                const skillMetadata = await this.readSkillMetadata(enabledSkillNames);
                for (const name of enabledSkillNames) {
                    const meta = skillMetadata.get(name);
                    skills.push({
                        name,
                        description: meta?.description,
                        emoji: meta?.emoji,
                        skillMd: meta?.skillMd,
                    });
                }
            }
            // ── Workspace files: list .md files with contents from workspace dir ─
            const wsFiles = await this.readWorkspaceFiles();
            const workspaceFiles = wsFiles.length > 0 ? wsFiles.map(f => f.name) : undefined;
            const workspaceFileContents = {};
            for (const f of wsFiles) {
                if (f.content)
                    workspaceFileContents[f.name] = f.content;
            }
            const snapshot = {
                model: model || undefined,
                tools: allTools.length > 0 ? allTools : undefined,
                channels: channels.length > 0 ? channels : undefined,
                cronEnabled: config.cron?.enabled ?? undefined,
                skills: skills.length > 0 ? skills : undefined,
                workspaceFiles,
                workspaceFileContents: Object.keys(workspaceFileContents).length > 0 ? workspaceFileContents : undefined,
            };
            // Simple hash comparison to avoid pushing unchanged config
            const hash = JSON.stringify(snapshot);
            if (hash === this.lastConfigHash)
                return null;
            this.lastConfigHash = hash;
            return snapshot;
        }
        catch {
            return null;
        }
    }
    /**
     * Read markdown files from the agent's workspace directory.
     * Returns filenames and contents. Each file capped at 50KB, total at 200KB.
     */
    async readWorkspaceFiles() {
        try {
            if (!this.runtime?.state?.resolveStateDir)
                return [];
            const { readdir, readFile } = await import("node:fs/promises");
            const { join } = await import("node:path");
            const MAX_FILE_SIZE = 50 * 1024; // 50KB per file
            const MAX_TOTAL_SIZE = 200 * 1024; // 200KB total
            const stateDir = this.runtime.state.resolveStateDir();
            const workspaceDir = join(stateDir, "workspace");
            const entries = await readdir(workspaceDir).catch(() => []);
            const mdFiles = entries.filter((f) => f.endsWith(".md")).sort();
            const results = [];
            let totalSize = 0;
            for (const name of mdFiles) {
                try {
                    let content = await readFile(join(workspaceDir, name), "utf-8");
                    if (content.length > MAX_FILE_SIZE) {
                        content = content.slice(0, MAX_FILE_SIZE);
                    }
                    if (totalSize + content.length > MAX_TOTAL_SIZE) {
                        // Still include filename but truncate content to fit
                        const remaining = MAX_TOTAL_SIZE - totalSize;
                        results.push({ name, content: remaining > 0 ? content.slice(0, remaining) : "" });
                        break;
                    }
                    totalSize += content.length;
                    results.push({ name, content });
                }
                catch {
                    results.push({ name, content: "" });
                }
            }
            return results;
        }
        catch {
            return [];
        }
    }
    /**
     * Read SKILL.md files for the given skill names.
     * Searches built-in skills dir and extension skill dirs.
     * Parses YAML frontmatter for description and emoji.
     * Returns a Map of skill name → metadata.
     */
    async readSkillMetadata(skillNames) {
        const result = new Map();
        if (skillNames.length === 0)
            return result;
        try {
            const { readFile, readdir, stat } = await import("node:fs/promises");
            const { join, dirname } = await import("node:path");
            // Collect candidate skill directories
            const skillDirs = [];
            // 1. Built-in skills: find openclaw's install dir via require.resolve or known paths
            try {
                const ocBin = await import("node:child_process").then(cp => cp.execSync("which openclaw", { encoding: "utf-8" }).trim());
                // Resolve symlink to get real path
                const { realpath } = await import("node:fs/promises");
                const realBin = await realpath(ocBin);
                // openclaw binary is at <prefix>/bin/openclaw or <prefix>/lib/node_modules/openclaw/dist/...
                // Walk up to find the skills dir
                let dir = dirname(realBin);
                for (let i = 0; i < 5; i++) {
                    const candidate = join(dir, "skills");
                    try {
                        const s = await stat(candidate);
                        if (s.isDirectory()) {
                            skillDirs.push(candidate);
                            break;
                        }
                    }
                    catch { }
                    // Also check lib/node_modules/openclaw/skills relative pattern
                    const nmCandidate = join(dir, "lib", "node_modules", "openclaw", "skills");
                    try {
                        const s = await stat(nmCandidate);
                        if (s.isDirectory()) {
                            skillDirs.push(nmCandidate);
                            break;
                        }
                    }
                    catch { }
                    dir = dirname(dir);
                }
            }
            catch { }
            // 2. Extension skill dirs (in ~/.openclaw/extensions/*/skills/)
            try {
                const homeDir = process.env.HOME || "/root";
                const extDir = join(homeDir, ".openclaw", "extensions");
                const extEntries = await readdir(extDir).catch(() => []);
                for (const ext of extEntries) {
                    const extSkillDir = join(extDir, ext, "skills");
                    try {
                        const s = await stat(extSkillDir);
                        if (s.isDirectory())
                            skillDirs.push(extSkillDir);
                    }
                    catch { }
                }
            }
            catch { }
            // Read SKILL.md for each skill name from the candidate dirs
            const MAX_SKILL_MD_SIZE = 10_000; // 10KB per SKILL.md
            for (const name of skillNames) {
                for (const dir of skillDirs) {
                    const skillMdPath = join(dir, name, "SKILL.md");
                    try {
                        let content = await readFile(skillMdPath, "utf-8");
                        if (content.length > MAX_SKILL_MD_SIZE) {
                            content = content.slice(0, MAX_SKILL_MD_SIZE);
                        }
                        // Parse YAML frontmatter
                        let description;
                        let emoji;
                        const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
                        if (fmMatch) {
                            const fm = fmMatch[1];
                            // Extract description
                            const descMatch = fm.match(/description:\s*"([^"]+)"/);
                            if (descMatch)
                                description = descMatch[1];
                            else {
                                const descMatch2 = fm.match(/description:\s*'([^']+)'/);
                                if (descMatch2)
                                    description = descMatch2[1];
                                else {
                                    const descMatch3 = fm.match(/description:\s+(.+)/);
                                    if (descMatch3)
                                        description = descMatch3[1].trim();
                                }
                            }
                            // Extract emoji from metadata
                            const emojiMatch = fm.match(/"emoji":\s*"([^"]+)"/);
                            if (emojiMatch)
                                emoji = emojiMatch[1];
                        }
                        result.set(name, { description, emoji, skillMd: content });
                        break; // Found in this dir, no need to check others
                    }
                    catch {
                        // Not found in this dir, try next
                    }
                }
            }
        }
        catch {
            // Non-fatal — return whatever we have
        }
        return result;
    }
}
// ── Module-level singleton ──────────────────────────────────────────────
let _pusher = null;
export function setTelemetryPusher(pusher) {
    _pusher = pusher;
}
export function getTelemetryPusher() {
    return _pusher;
}
//# sourceMappingURL=pusher.js.map