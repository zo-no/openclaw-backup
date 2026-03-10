/**
 * Channel Runtime — stores the PluginRuntime reference for use by channel adapters.
 *
 * Follows the same pattern as the Telegram channel extension.
 */
let _runtime = null;
export function setBlayRuntime(runtime) {
    _runtime = runtime;
}
export function getBlayRuntime() {
    if (!_runtime) {
        throw new Error("[blay] PluginRuntime not initialized — setBlayRuntime() must be called first");
    }
    return _runtime;
}
//# sourceMappingURL=runtime.js.map