const crypto = require('crypto');
const BASE = 'https://api.kipay.biz.id';
const CLIENT_KEY = process.env.KIPAY_SNAP_CLIENT_KEY;
const CLIENT_SECRET = process.env.KIPAY_SNAP_CLIENT_SECRET;
const json = (statusCode, data) => ({ statusCode, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, body: JSON.stringify(data) });
const timestamp = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
const sign = value => crypto.createHmac('sha512', CLIENT_SECRET).update(value).digest('base64');
async function readJson(r) { const raw = await r.text(); if (!raw) throw new Error(`KiPay mengirim respons kosong (HTTP ${r.status}).`); try { return JSON.parse(raw); } catch { console.error('KiPay status non-JSON', r.status, raw.slice(0,300)); throw new Error(`Respons KiPay bukan JSON (HTTP ${r.status}).`); } }
async function token() {
  const ts = timestamp(); const r = await fetch(`${BASE}/snap/v1.0/access-token/b2b`, { method:'POST', headers:{'Content-Type':'application/json','X-TIMESTAMP':ts,'X-CLIENT-KEY':CLIENT_KEY,'X-SIGNATURE':sign(`${CLIENT_KEY}|${ts}`)}, body:JSON.stringify({grantType:'client_credentials'}) });
  const d = await readJson(r); if (!r.ok || d.responseCode !== '2007300' || !d.accessToken) throw new Error(`Token KiPay gagal: ${d.responseCode || r.status} ${d.responseMessage || ''}`); return d.accessToken;
}
async function query(payload, access) {
  const path='/snap/v1.0/qr/qr-mpm-query', ts=timestamp(), body=JSON.stringify(payload), hash=crypto.createHash('sha256').update(body).digest('hex');
  const stringToSign=`POST:${path}:${access}:${hash}:${ts}`;
  const r=await fetch(`${BASE}${path}`,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json',Authorization:`Bearer ${access}`,'X-TIMESTAMP':ts,'X-PARTNER-ID':CLIENT_KEY,'X-EXTERNAL-ID':crypto.randomUUID(),'X-SIGNATURE':sign(stringToSign)},body});
  const d=await readJson(r); if(!r.ok || d.responseCode!=='2005100') throw new Error(`Cek status KiPay gagal: ${d.responseCode || r.status} ${d.responseMessage || ''}`); return d;
}
exports.handler=async event=>{
  if(event.httpMethod!=='GET') return json(405,{error:'Method tidak diizinkan.'});
  if(!CLIENT_KEY||!CLIENT_SECRET) return json(500,{error:'Kredensial SNAP belum dipasang di Netlify.'});
  const trx=event.queryStringParameters?.trx_id; if(!trx||!/^QRIS-[A-Za-z0-9_-]{3,80}$/.test(trx)) return json(400,{error:'ID transaksi tidak valid.'});
  try { const access=await token(); const d=await query({originalReferenceNo:trx,serviceCode:'47'},access); const s=d.latestTransactionStatus; return json(200,{trx_id:d.originalReferenceNo,status:s==='00'?'paid':s==='06'?'expired':'pending',provider_status:s,amount:Number.parseFloat(d.amount?.value||'0'),paid_at:d.paidTime||null}); }
  catch(e){console.error('payment-status:',e);return json(502,{error:e.message||'Gagal membaca status KiPay.'});}
};
