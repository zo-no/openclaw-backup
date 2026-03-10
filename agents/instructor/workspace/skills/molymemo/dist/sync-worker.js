export class SyncWorker {
    pending = new Map();
    inProgress = new Map();
    syncedTimestamps = new Map();
    maxConcurrent;
    pullFile;
    logger = null;
    constructor(pullFile, maxConcurrent = 3) {
        this.pullFile = pullFile;
        this.maxConcurrent = maxConcurrent;
    }
    setLogger(logger) {
        this.logger = logger;
    }
    setSyncedTimestamp(path, timestamp) {
        if (timestamp)
            this.syncedTimestamps.set(path, timestamp);
    }
    queueSync(path, latestAt) {
        const syncedTs = this.syncedTimestamps.get(path);
        if (syncedTs !== undefined && syncedTs >= latestAt) {
            return;
        }
        const inProgressTs = this.inProgress.get(path);
        if (inProgressTs !== undefined && inProgressTs >= latestAt) {
            return;
        }
        const pendingTs = this.pending.get(path);
        if (pendingTs !== undefined && pendingTs >= latestAt) {
            return;
        }
        this.pending.set(path, latestAt);
        this.drain();
    }
    onPullComplete(path, latestAt) {
        this.inProgress.delete(path);
        if (latestAt)
            this.syncedTimestamps.set(path, latestAt);
        this.drain();
    }
    onPullFailed(path) {
        this.inProgress.delete(path);
        this.drain();
    }
    drain() {
        if (this.inProgress.size >= this.maxConcurrent)
            return;
        for (const [path, latestAt] of this.pending) {
            if (this.inProgress.has(path))
                continue;
            this.pending.delete(path);
            this.inProgress.set(path, latestAt);
            this.logger?.info(`Pulling ${path}`);
            this.pullFile(path);
            if (this.inProgress.size >= this.maxConcurrent)
                break;
        }
    }
}
//# sourceMappingURL=sync-worker.js.map