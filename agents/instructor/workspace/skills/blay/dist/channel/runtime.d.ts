/**
 * Channel Runtime — stores the PluginRuntime reference for use by channel adapters.
 *
 * Follows the same pattern as the Telegram channel extension.
 */
import type { PluginRuntime } from "openclaw/plugin-sdk";
export declare function setBlayRuntime(runtime: PluginRuntime): void;
export declare function getBlayRuntime(): PluginRuntime;
