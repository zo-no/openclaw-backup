import * as fs from "node:fs";
import * as path from "node:path";
const ZERO_TIME = "0001-01-01T00:00:00Z";
export class ChatStore {
    pluginDir;
    logger;
    constructor(workspaceDir, pluginId, logger) {
        this.pluginDir = path.join(workspaceDir, pluginId);
        this.logger = logger;
    }
    getPluginDir() {
        return this.pluginDir;
    }
    getDataDir() {
        return path.join(this.pluginDir, "chat-data");
    }
    getDataPath(relativePath) {
        return path.join(this.getDataDir(), relativePath);
    }
    getMetaPath(relativePath) {
        return path.join(this.getDataDir(), relativePath.replace(/\.[^.]+$/, ".meta.json"));
    }
    getSuggestionsPath() {
        return path.join(this.pluginDir, "molymemo-suggestions.json");
    }
    ensureDir(filePath) {
        const dir = path.dirname(filePath);
        if (!fs.existsSync(dir))
            fs.mkdirSync(dir, { recursive: true });
    }
    readMeta(relativePath) {
        try {
            const raw = fs.readFileSync(this.getMetaPath(relativePath), "utf-8");
            return JSON.parse(raw);
        }
        catch {
            return null;
        }
    }
    writeMeta(relativePath, meta) {
        const metaPath = this.getMetaPath(relativePath);
        this.ensureDir(metaPath);
        fs.writeFileSync(metaPath, JSON.stringify(meta) + "\n", "utf-8");
    }
    scanLocalFiles() {
        const dataDir = this.getDataDir();
        if (!fs.existsSync(dataDir)) {
            this.logger.info(`scanLocalFiles: dataDir not found: ${dataDir}`);
            return [];
        }
        const files = [];
        const scanDir = (dir, prefix) => {
            const entries = fs.readdirSync(dir, { withFileTypes: true });
            for (const entry of entries) {
                if (entry.isDirectory()) {
                    scanDir(path.join(dir, entry.name), `${prefix}${entry.name}/`);
                }
                else if (entry.isFile() && entry.name.endsWith(".meta.json")) {
                    const metaPath = `${prefix}${entry.name.replace(/\.meta\.json$/, ".md")}`;
                    const meta = this.readMeta(metaPath);
                    if (!meta)
                        continue;
                    const filePath = meta.path ?? metaPath;
                    files.push({
                        path: filePath,
                        last_sync_at: meta.latest_at ?? "",
                    });
                }
            }
        };
        scanDir(dataDir, "");
        return files;
    }
    writeFileData(msg) {
        if (msg.mode === "none") {
            this.logger.info(`No updates for ${msg.path}`);
            return;
        }
        const dataPath = this.getDataPath(msg.path);
        this.ensureDir(dataPath);
        if (msg.content) {
            if (msg.mode === "append") {
                fs.appendFileSync(dataPath, msg.content, "utf-8");
            }
            else {
                fs.writeFileSync(dataPath, msg.content, "utf-8");
            }
        }
        const existingMeta = this.readMeta(msg.path);
        const meta = {
            path: msg.path,
            latest_at: msg.latest_at && msg.latest_at !== ZERO_TIME
                ? msg.latest_at
                : (existingMeta?.latest_at ?? ""),
        };
        if (msg.title)
            meta.title = msg.title;
        else if (existingMeta?.title)
            meta.title = existingMeta.title;
        if (msg.url)
            meta.url = msg.url;
        else if (existingMeta?.url)
            meta.url = existingMeta.url;
        this.writeMeta(msg.path, meta);
        this.logger.info(`Synced ${msg.path} [${msg.mode}]`);
    }
}
//# sourceMappingURL=chat-store.js.map