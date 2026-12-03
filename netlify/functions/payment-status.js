
const json = (statusCode, data) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  },
  body: JSON.stringify(data)
});

exports.handler = async (event) => {
  if (event.httpMethod !== "GET") {
    return json(405, { error: "Method tidak diizinkan." });
  }

  const apiKey = process.env.KIPAY_API_KEY;
  if (!apiKey) {
    return json(500, { error: "KIPAY_API_KEY belum dipasang." });
  }

  const trx = event.queryStringParameters?.trx_id;

  if (!trx || !/^[A-Za-z0-9_-]{3,80}$/.test(trx)) {
    return json(400, { error: "ID transaksi tidak valid." });
  }

  try {
    const response = await fetch(
      `https://api.kipay.biz.id/api/pay/${encodeURIComponent(apiKey)}/transactions/${encodeURIComponent(trx)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json"
        }
      }
    );

    const raw = await response.text();
    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      return json(502, { error: "Respons KiPay bukan JSON." });
    }

    if (!response.ok) {
      return json(502, {
        error: data.message || data.error || "Gagal mengecek transaksi."
      });
    }

    return json(200, {
      trx_id: data.trx_id,
      status: data.status,
      amount: data.amount,
      requested_amount: data.requested_amount,
      expires_at: data.expires_at,
      qr_url: data.qr_url
    });

  } catch (error) {
    console.error("Payment status error:", error);
    return json(502, { error: "Gagal menghubungi KiPay." });
  }
};
      
