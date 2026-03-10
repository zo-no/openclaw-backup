/**
 * Shared state — holds the BlayClient reference for use by channel modules.
 */
let _client = null;
export function setBlayClient(client) {
    _client = client;
}
export function getBlayClient() {
    return _client;
}
//# sourceMappingURL=state.js.map