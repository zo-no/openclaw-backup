import { z } from "zod";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
declare const molyMemoPlugin: {
    id: string;
    name: string;
    description: string;
    configSchema: z.ZodObject<{
        apiKey: z.ZodOptional<z.ZodString>;
        debug: z.ZodOptional<z.ZodBoolean>;
        maxSuggestions: z.ZodOptional<z.ZodNumber>;
        pushIntervalMinutes: z.ZodOptional<z.ZodNumber>;
        sessionIdleMinutes: z.ZodOptional<z.ZodNumber>;
    }, "strict", z.ZodTypeAny, {
        debug?: boolean | undefined;
        maxSuggestions?: number | undefined;
        apiKey?: string | undefined;
        pushIntervalMinutes?: number | undefined;
        sessionIdleMinutes?: number | undefined;
    }, {
        debug?: boolean | undefined;
        maxSuggestions?: number | undefined;
        apiKey?: string | undefined;
        pushIntervalMinutes?: number | undefined;
        sessionIdleMinutes?: number | undefined;
    }>;
    register(api: OpenClawPluginApi): void;
};
export default molyMemoPlugin;
//# sourceMappingURL=index.d.ts.map