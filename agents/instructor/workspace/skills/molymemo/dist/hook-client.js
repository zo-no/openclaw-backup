export async function postAgentHook(config, payload, logger) {
    const { gatewayPort, hooksPath, hooksToken } = config;
    if (!hooksToken) {
        logger.warn("Cannot call hooks/agent: hooks.token not configured");
        return false;
    }
    try {
        const url = `http://127.0.0.1:${gatewayPort}${hooksPath}/agent`;
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${hooksToken}`,
            },
            body: JSON.stringify(payload),
        });
        if (!res.ok) {
            const text = await res.text();
            logger.warn(`hooks/agent failed: ${res.status} ${text}`);
            return false;
        }
        return true;
    }
    catch (err) {
        logger.error(`hooks/agent request error: ${err}`);
        return false;
    }
}
//# sourceMappingURL=hook-client.js.map