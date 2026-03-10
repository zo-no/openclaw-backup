import type { PluginLogger } from "./server-client.js";
import type { PullFileResult } from "./server-client.js";
import type { FileInfo } from "./server-client.js";
export interface FileMeta {
    path?: string;
    latest_at: string;
    title?: string;
    url?: string;
    analyzed_at?: string;
}
export declare class ChatStore {
    private pluginDir;
    private logger;
    constructor(workspaceDir: string, pluginId: string, logger: PluginLogger);
    getPluginDir(): string;
    getDataDir(): string;
    getDataPath(relativePath: string): string;
    getMetaPath(relativePath: string): string;
    getSuggestionsPath(): string;
    ensureDir(filePath: string): void;
    readMeta(relativePath: string): FileMeta | null;
    writeMeta(relativePath: string, meta: FileMeta): void;
    scanLocalFiles(): FileInfo[];
    writeFileData(msg: PullFileResult): void;
}
//# sourceMappingURL=chat-store.d.ts.map