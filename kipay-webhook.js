const crypto = require("crypto");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };
  const secret = process.env.KIPAY_WEBHOOK_SECRET;
  const apiKey = process.env.KIPAY_API_KEY;
  if (!secret || !apiKey) return { statusCode: 500, body: "Webhook secrets not configured" };

  const rawBody = event.body || "";
  const timestamp = event.headers["x-webhook-timestamp"] || event.headers["X-Webhook-Timestamp"] || "";
  const deliveryId = event.headers["x-webhook-delivery"] || event.headers["X-Webhook-Delivery"] || "";
  const signature = event.headers["x-webhook-signature"] || event.headers["X-Webhook-Signature"] || "";
  const sentAt = Date.parse(timestamp);
  if (!timestamp || !deliveryId || !signature || !Number.isFinite(sentAt) || Math.abs(Date.now() - sentAt) > 5 * 60 * 1000) {
    return { statusCode: 401, body: "Invalid webhook headers or stale timestamp" };
  }

  const signed = `${timestamp}.${deliveryId}.${rawBody}`;
  const expected = "sha256=" + crypto.createHmac("sha256", secret).update(signed).digest("hex");
  const a = Buffer.from(signature), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { statusCode: 401, body: "Invalid signature" };

  let payload;
  try { payload = JSON.parse(rawBody); } catch { return { statusCode: 400, body: "Invalid JSON" }; }
  if (payload.event === "webhook.test") return { statusCode: 200, body: "Webhook test received" };
  if (!["transaction.paid", "transaction.expired"].includes(payload.event)) return { statusCode: 200, body: "Ignored event" };

  const trxId = payload.transaction?.trx_id;
  if (!trxId) return { statusCode: 400, body: "Missing trx_id" };

  // Always re-read transaction from Kipay before treating it as paid.
  try {
    const r = await fetch(`https://api.kipay.biz.id/api/pay/${encodeURIComponent(apiKey)}/transactions/${encodeURIComponent(trxId)}`, {
      headers: { "Accept": "application/json" }
    });
    const raw = await r.text();
    let tx = {};
    try { tx = raw ? JSON.parse(raw) : {}; }
    catch {
      console.error("Kipay webhook verification returned non-JSON", r.status, raw.slice(0, 500));
      return { statusCode: 502, body: "Kipay verification returned non-JSON" };
    }
    if (!r.ok) return { statusCode: 502, body: "Could not verify transaction with Kipay" };
    if (payload.event === "transaction.paid" && tx.status !== "paid") {
      return { statusCode: 409, body: "Transaction is not paid according to Kipay" };
    }
    // TODO: Update the matching Firestore order using Firebase Admin credentials.
    // Deduplicate by X-Webhook-Delivery before fulfilling any product/service.
    console.log("Verified Kipay event", payload.event, trxId, tx.status, deliveryId);
    return { statusCode: 200, body: "Verified; order fulfillment adapter not configured" };
  } catch (e) {
    console.error(e);
    return { statusCode: 502, body: "Verification request failed" };
  }
};
