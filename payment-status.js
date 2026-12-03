// Status checker for the Direct API transaction created by create-payment.js.
const json = (statusCode, data) => ({
  statusCode,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  body: JSON.stringify(data)
});

exports.handler = async (event) => {
  if (event.httpMethod !== "GET") return json(405, { error: "Method tidak diizinkan." });
  const apiKey = process.env.KIPAY_API_KEY;
  if (!apiKey) return json(500, { error: "KIPAY_API_KEY belum dipasang di Netlify." });
  const trx = event.queryStringParameters?.trx_id;
  if (!trx || !/^[A-Za-z0-9_-]{3,100}$/.test(trx)) return json(400, { error: "ID transaksi tidak valid." });
  try {
    const response = await fetch(`https://api.kipay.biz.id/api/pay/${encodeURIComponent(apiKey)}/transactions/${encodeURIComponent(trx)}`, { headers: { Accept: "application/json" } });
    const raw = await response.text();
    let data;
    try { data = raw ? JSON.parse(raw) : {}; } catch { return json(502, { error: `Respons Kipay bukan JSON (HTTP ${response.status}).` }); }
    if (!response.ok) return json(502, { error: data.message || data.error || `Kipay gagal membaca transaksi (HTTP ${response.status}).` });
    const rawStatus = String(data.status || "pending").toLowerCase();
    const status = ["paid", "success", "completed", "settlement"].includes(rawStatus) ? "paid" : ["expired", "expire"].includes(rawStatus) ? "expired" : ["failed", "cancelled", "canceled"].includes(rawStatus) ? "failed" : "pending";
    return json(200, { trx_id: data.trx_id || trx, status, amount: Number(data.amount || data.requested_amount || 0), expires_at: data.expires_at || null, provider_status: rawStatus });
  } catch (error) {
    console.error("payment-status:", error);
    return json(502, { error: "Tidak dapat terhubung ke Kipay. Coba lagi." });
  }
};
