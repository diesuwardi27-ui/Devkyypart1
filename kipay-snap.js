const crypto = require('crypto');
const BASE = 'https://api.kipay.biz.id';
const CLIENT_KEY = process.env.KIPAY_SNAP_CLIENT_KEY;
const CLIENT_SECRET = process.env.KIPAY_SNAP_CLIENT_SECRET;

function json(statusCode, data) {
  return { statusCode, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, body: JSON.stringify(data) };
}
function timestamp() { return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'); }
function sign(value) { return crypto.createHmac('sha512', CLIENT_SECRET).update(value).digest('base64'); }
async function readJson(response, label) {
  const raw = await response.text();
  if (!raw) throw new Error(`${label}: KiPay mengirim body kosong (HTTP ${response.status}).`);
  try { return JSON.parse(raw); }
  catch { console.error(`${label}: non-JSON HTTP ${response.status}`, raw.slice(0, 300)); throw new Error(`${label}: respons KiPay bukan JSON (HTTP ${response.status}).`); }
}
async function accessToken() {
  const ts = timestamp();
  const response = await fetch(`${BASE}/snap/v1.0/access-token/b2b`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-TIMESTAMP': ts, 'X-CLIENT-KEY': CLIENT_KEY, 'X-SIGNATURE': sign(`${CLIENT_KEY}|${ts}`) },
    body: JSON.stringify({ grantType: 'client_credentials' })
  });
  const data = await readJson(response, 'Access token');
  if (!response.ok || data.responseCode !== '2007300' || !data.accessToken) throw new Error(`KiPay token gagal: ${data.responseCode || response.status} ${data.responseMessage || ''}`);
  return data.accessToken;
}
async function snapPost(path, payload, token) {
  const ts = timestamp();
  const body = JSON.stringify(payload);
  const hash = crypto.createHash('sha256').update(body).digest('hex');
  const stringToSign = `POST:${path}:${token}:${hash}:${ts}`;
  const response = await fetch(`${BASE}${path}`, { method: 'POST', headers: {
    'Content-Type': 'application/json', 'Accept': 'application/json', Authorization: `Bearer ${token}`,
    'X-TIMESTAMP': ts, 'X-PARTNER-ID': CLIENT_KEY, 'X-EXTERNAL-ID': crypto.randomUUID(), 'X-SIGNATURE': sign(stringToSign)
  }, body });
  const data = await readJson(response, 'SNAP API');
  if (!response.ok) throw new Error(`KiPay HTTP ${response.status}: ${data.responseMessage || data.message || 'Request gagal'}`);
  return data;
}
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method tidak diizinkan.' });
  if (!CLIENT_KEY || !CLIENT_SECRET) return json(500, { error: 'Kredensial SNAP Production belum dipasang. Isi KIPAY_SNAP_CLIENT_KEY dan KIPAY_SNAP_CLIENT_SECRET di Netlify.' });
  try {
    const input = JSON.parse(event.body || '{}');
    const amount = Number(input.amount);
    const orderId = String(input.orderId || '');
    if (!Number.isSafeInteger(amount) || amount < 1 || !/^[A-Za-z0-9._-]{1,64}$/.test(orderId)) return json(400, { error: 'Nominal atau ID pesanan tidak valid.' });
    const token = await accessToken();
    const result = await snapPost('/snap/v1.0/qr/qr-mpm-generate', {
      partnerReferenceNo: orderId,
      amount: { value: `${amount}.00`, currency: 'IDR' },
      additionalInfo: { note: `DEVKYYY STORE ${orderId}` }
    }, token);
    if (result.responseCode !== '2004700' || !result.referenceNo || !result.qrContent) {
      return json(502, { error: `KiPay gagal membuat QR: ${result.responseCode || '-'} ${result.responseMessage || 'Respons tidak lengkap'}` });
    }
    return json(200, { trx_id: result.referenceNo, partnerReferenceNo: result.partnerReferenceNo || orderId,
      status: 'pending', amount: Number.parseFloat(result.amount?.value || amount), qr_content: result.qrContent,
      expires_at: result.additionalInfo?.expiresAt || null, mode: result.additionalInfo?.mode || null });
  } catch (error) { console.error('create-payment:', error); return json(502, { error: error.message || 'Gagal membuat pembayaran KiPay.' }); }
};
