/**
 * Shared state — holds the BlayClient reference for use by channel modules.
 */
import type { BlayClient } from "../client.js";
export declare function setBlayClient(client: BlayClient): void;
export declare function getBlayClient(): BlayClient | null;
