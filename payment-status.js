// Server-side status lookup. Never trust a status sent by the browser.
exports.handler = async (event) => {
  if (event.httpMethod !== "GET") return { statusCode: 405, body: "Method Not Allowed" };
  const trxId = event.queryStringParameters?.trx_id;
  const key = process.env.KIPAY_API_KEY;
  if (!key || !trxId || !/^[A-Za-z0-9_-]{4,80}$/.test(trxId)) {
    return { statusCode: 400, body: JSON.stringify({ error: "Parameter tidak valid." }) };
  }
  try {
    const r = await fetch(`https://api.kipay.biz.id/api/pay/${encodeURIComponent(key)}/transactions/${encodeURIComponent(trxId)}`, {
      headers: { "Accept": "application/json" }
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return { statusCode: 502, body: JSON.stringify({ error: "Gagal membaca status pembayaran." }) };
    return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ trx_id: data.trx_id, status: data.status, amount: data.amount, expires_at: data.expires_at }) };
  } catch (e) {
    console.error(e);
    return { statusCode: 502, body: JSON.stringify({ error: "Koneksi ke Kipay gagal." }) };
  }
};
