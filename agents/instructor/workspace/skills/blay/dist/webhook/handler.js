/**
 * Webhook Handler — receives inbound webhook events from Blay.
 *
 * This is now a thin HTTP handler that verifies the webhook signature
 * and forwards events to the native channel inbound pipeline.
 * All agent triggering logic is handled by OpenClaw's auto-reply system.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { enqueueDispatch } from "../channel/plugin.js";
function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        req.on("data", (chunk) => chunks.push(chunk));
        req.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
        req.on("error", reject);
    });
}
function verifySignature(body, signature, secret) {
    const expected = createHmac("sha256", secret).update(body).digest("hex");
    const expectedSignature = `sha256=${expected}`;
    // Use timingSafeEqual to prevent timing attacks
    try {
        const receivedBuffer = Buffer.from(signature, "utf-8");
        const expectedBuffer = Buffer.from(expectedSignature, "utf-8");
        // timingSafeEqual throws if buffer lengths differ
        if (receivedBuffer.length !== expectedBuffer.length) {
            return false;
        }
        return timingSafeEqual(receivedBuffer, expectedBuffer);
    }
    catch {
        return false;
    }
}
export function createWebhookHandler(config) {
    return async (req, res) => {
        if (req.method !== "POST") {
            res.writeHead(405, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Method not allowed" }));
            return;
        }
        const body = await readBody(req);
        // Verify HMAC signature if secret is configured
        if (config.webhookSecret) {
            const signature = req.headers["x-blay-signature"];
            if (!signature || !verifySignature(body, signature, config.webhookSecret)) {
                res.writeHead(401, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ error: "Invalid signature" }));
                return;
            }
        }
        let payload;
        try {
            payload = JSON.parse(body);
        }
        catch {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Invalid JSON" }));
            return;
        }
        // Dispatch through the sequential queue (fire-and-forget)
        enqueueDispatch(payload).catch((err) => {
            console.error("[blay] Webhook dispatch error:", err);
        });
        // Respond immediately (webhook delivery expects fast response)
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
    };
}
//# sourceMappingURL=handler.js.map