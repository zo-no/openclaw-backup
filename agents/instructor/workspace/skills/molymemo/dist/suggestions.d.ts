export interface SuggestionContext {
    platform: string;
    sessionPath: string;
    summary: string;
}
export interface Suggestion {
    id: string;
    name: string;
    content: string;
    context: SuggestionContext[];
    createdAt: string;
    pushed: boolean;
}
export declare function readSuggestions(filePath: string): Suggestion[];
export declare function writeSuggestionsAtomic(filePath: string, suggestions: Suggestion[]): void;
export declare function markSuggestionsPushed(filePath: string, ids: string[]): void;
export declare function getUnpushedSuggestions(filePath: string): Suggestion[];
//# sourceMappingURL=suggestions.d.ts.map