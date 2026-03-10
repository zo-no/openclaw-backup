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
import type { BlayClient } from "../client.js";
export interface TelemetryPusherOpts {
    client: BlayClient;
    /** Optional: OpenClaw runtime for reading cron.json and config */
    runtime?: any;
}
export declare class TelemetryPusher {
    private client;
    private runtime;
    private interval;
    private startedAt;
    private runsCompleted;
    private runsFailed;
    private lastConfigHash;
    private observedTools;
    constructor(opts: TelemetryPusherOpts);
    /** Start periodic telemetry pushes. Called on gateway_start. */
    start(): void;
    /** Stop periodic pushes. Called on gateway_stop. */
    stop(): void;
    /** Record a completed run (called from run tracker). */
    recordRunCompleted(): void;
    /** Record a failed run (called from run tracker). */
    recordRunFailed(): void;
    /** Record an observed tool name (cumulative across the session). */
    recordToolName(name: string): void;
    /** Gather all telemetry data and POST to the API. */
    private pushSnapshot;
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
    private readCronJobs;
    /**
     * Phase 4: Read agent config from OpenClaw runtime.
     * Returns null if config hasn't changed since last push.
     */
    private readConfig;
    /**
     * Read markdown files from the agent's workspace directory.
     * Returns filenames and contents. Each file capped at 50KB, total at 200KB.
     */
    private readWorkspaceFiles;
    /**
     * Read SKILL.md files for the given skill names.
     * Searches built-in skills dir and extension skill dirs.
     * Parses YAML frontmatter for description and emoji.
     * Returns a Map of skill name → metadata.
     */
    private readSkillMetadata;
}
export declare function setTelemetryPusher(pusher: TelemetryPusher | null): void;
export declare function getTelemetryPusher(): TelemetryPusher | null;
