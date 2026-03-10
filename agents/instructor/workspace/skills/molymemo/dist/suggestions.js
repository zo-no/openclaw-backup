import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";
export function readSuggestions(filePath) {
    try {
        const raw = fs.readFileSync(filePath, "utf-8");
        const data = JSON.parse(raw);
        if (Array.isArray(data))
            return data;
        return [];
    }
    catch {
        return [];
    }
}
export function writeSuggestionsAtomic(filePath, suggestions) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir))
        fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${filePath}.${crypto.randomBytes(6).toString("hex")}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(suggestions, null, 2) + "\n", "utf-8");
    fs.renameSync(tmpPath, filePath);
}
export function markSuggestionsPushed(filePath, ids) {
    const suggestions = readSuggestions(filePath);
    const idSet = new Set(ids);
    let changed = false;
    for (const s of suggestions) {
        if (idSet.has(s.id) && !s.pushed) {
            s.pushed = true;
            changed = true;
        }
    }
    if (changed)
        writeSuggestionsAtomic(filePath, suggestions);
}
export function getUnpushedSuggestions(filePath) {
    return readSuggestions(filePath).filter((s) => !s.pushed);
}
//# sourceMappingURL=suggestions.js.map