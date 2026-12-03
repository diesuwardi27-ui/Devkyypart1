DEVKYYY STORE — GABUNGAN TAHAP 3 + 4

TAHAP 3: ADMIN PANEL + FIREBASE
- Login/register/logout Firebase Authentication.
- Lupa kata sandi via Firebase email reset.
- Firestore users dan orders.
- Admin dashboard: statistik pesanan, tambah/hapus produk, ubah status order.
- Admin panel hanya terlihat jika users/{uid}.role bernilai "admin".
- Setelah daftar akun admin, buka Firestore > users > dokumen UID akun tersebut, ubah field role menjadi string "admin".
- Salin firestore.rules ke Firestore Rules lalu Publish.
- Catatan: produk yang ditambahkan dari admin tersimpan di Firestore; sinkronisasi katalog publik dari Firestore perlu langkah tambahan sebelum dipakai sebagai katalog produksi.

TAHAP 4: KIPAY
- Netlify Function membuat invoice.
- UI QRIS jika Kipay mengembalikan qr_url.
- Endpoint cek status transaksi.
- Webhook memvalidasi HMAC signature dan timestamp, lalu cek ulang status transaksi melalui API Kipay.
- URL webhook: https://DOMAIN-NETLIFY-KAMU/webhooks/kipay

KONFIGURASI WAJIB
1. Isi firebase-config.js dengan Firebase Web App config.
2. Aktifkan Email/Password dan buat Firestore.
3. Atur Firestore rules dari firestore.rules.
4. Netlify Environment Variables:
   KIPAY_API_KEY = API key project Kipay yang benar untuk endpoint transaksi.
   KIPAY_WEBHOOK_SECRET = secret yang diberikan saat konfigurasi webhook Kipay.
5. Deploy ulang setelah mengubah environment variables.
6. Isi URL webhook di dashboard Kipay dan jalankan Test Webhook.

KEAMANAN / BELUM SELESAI
- Pastikan API path, payload, response fields, dan signature headers cocok dengan dokumentasi/setting project Kipay yang sedang aktif. Jangan anggap berhasil sebelum test transaksi nominal kecil.
- Webhook belum memperbarui status Firestore order secara otomatis. Webhook hanya memvalidasi signature dan status Kipay lalu mencatat log. Admin perlu memeriksa dan mengubah status secara manual sampai adapter Firestore Admin SDK dan deduplikasi event dipasang.
- Jangan ubah order menjadi paid berdasarkan klik browser atau screenshot bukti transfer.
- Produk yang diproses harus layanan yang legal dan berizin.
