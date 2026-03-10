import type { PluginLogger } from "./server-client.js";
export type PullFileFn = (path: string) => void;
export declare class SyncWorker {
    private pending;
    private inProgress;
    private syncedTimestamps;
    private maxConcurrent;
    private pullFile;
    private logger;
    constructor(pullFile: PullFileFn, maxConcurrent?: number);
    setLogger(logger: PluginLogger): void;
    setSyncedTimestamp(path: string, timestamp: string): void;
    queueSync(path: string, latestAt: string): void;
    onPullComplete(path: string, latestAt: string): void;
    onPullFailed(path: string): void;
    private drain;
}
//# sourceMappingURL=sync-worker.d.ts.map