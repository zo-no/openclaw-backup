/**
 * ProductBoard OpenClaw Plugin
 *
 * Provides integration with ProductBoard for managing features, products,
 * customer feedback notes, and workspace users.
 */
import { PluginAPI } from './client/types.js';
/**
 * Plugin registration function called by OpenClaw
 */
export default function register(api: PluginAPI): void;
export type { PluginAPI, PluginConfig } from './client/types.js';
export { ProductBoardClient } from './client/api-client.js';
export { ProductBoardError } from './client/errors.js';
