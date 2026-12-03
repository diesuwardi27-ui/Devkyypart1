DEVKYYY STORE — INTEGRASI KIPAY SNAP PRODUCTION

Integrasi pembayaran telah dialihkan dari Direct API lama ke KiPay SNAP API:
- POST /snap/v1.0/access-token/b2b untuk token.
- POST /snap/v1.0/qr/qr-mpm-generate untuk membuat QRIS.
- POST /snap/v1.0/qr/qr-mpm-query untuk memeriksa status.
- Request ditandatangani HMAC-SHA512 sesuai dokumentasi KiPay.
- QR dibuat dari qrContent (tidak mengekspos credential ke browser).
- Respons API dibaca sebagai text lalu divalidasi JSON; respons kosong/non-JSON menghasilkan pesan error yang jelas.

NETLIFY ENVIRONMENT VARIABLES (WAJIB)
KIPAY_SNAP_CLIENT_KEY = Client Key project KiPay (format kpc_...)
KIPAY_SNAP_CLIENT_SECRET = Client Secret project KiPay

Ambil kedua kredensial SNAP dari kartu project KiPay. Pastikan project KiPay sudah berada pada mode Production/live. API Key Direct lama (mis. kps_/apg_/qpg_pub_) bukan pengganti Client Key dan Client Secret SNAP.
Setelah menambah/mengubah Environment Variables, lakukan deploy ulang Netlify.
Jangan taruh Client Secret di app.js, index.html, atau file frontend.

ENDPOINT INTERNAL NETLIFY
POST /.netlify/functions/create-payment
Body JSON: {"amount":10000,"orderId":"DVK123456789"}
GET /.netlify/functions/payment-status?trx_id=QRIS-...

Catatan:
- Kode mengharapkan responseCode 2007300 untuk token, 2004700 untuk generate QR, dan 2005100 untuk query status.
- Status latestTransactionStatus 00 = paid, 03 = pending, 06 = expired.
- KiPay menentukan mode transaksi berdasarkan mode project dan credential yang digunakan. Periksa mode project di dashboard sebelum transaksi live.
- Lakukan uji pembayaran nominal kecil setelah kredensial Production dipasang.
- Webhook lama belum dimigrasikan ke kontrak SNAP. Status pada halaman checkout dibaca melalui endpoint query SNAP; jangan otomatis mengirim produk/jasa hanya berdasarkan tampilan browser. Webhook dan pemenuhan order perlu disesuaikan/diuji terpisah.
