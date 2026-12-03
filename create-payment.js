// Netlify Function: create a Kipay QRIS transaction.
// Required Netlify environment variable: KIPAY_API_KEY
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };
  try {
    const { amount, orderId } = JSON.parse(event.body || "{}");
    if (!Number.isInteger(amount) || amount < 1 || typeof orderId !== "string" || !/^DVK[A-Za-z0-9_-]{4,40}$/.test(orderId)) {
      return { statusCode: 400, body: JSON.stringify({ error: "Nominal atau orderId tidak valid." }) };
    }
    const apiKey = process.env.KIPAY_API_KEY;
    if (!apiKey) return { statusCode: 500, body: JSON.stringify({ error: "KIPAY_API_KEY belum dipasang di Netlify." }) };

    const response = await fetch(`https://api.kipay.biz.id/api/pay/${encodeURIComponent(apiKey)}/transactions`, {
      method: "POST",
      headers: { "Accept": "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ amount, note: orderId })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Kipay create transaction error", response.status, data);
      return { statusCode: 502, body: JSON.stringify({ error: "Kipay gagal membuat transaksi.", providerStatus: response.status }) };
    }
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId, trx_id: data.trx_id, status: data.status,
        requested_amount: data.requested_amount, amount: data.amount,
        unique_code: data.unique_code, fee_amount: data.fee_amount,
        expires_at: data.expires_at, qr_url: data.qr_url, qr_payload: data.qr_payload
      })
    };
  } catch (error) {
    console.error(error);
    return { statusCode: 400, body: JSON.stringify({ error: "Request tidak valid." }) };
  }
};
