DEVKYYY STORE PRO — Netlify + Firebase starter

DEPLOY
1. Isi firebase-config.js dari Firebase Console > Project settings > Your apps > Web app.
2. Firebase Console > Authentication > Sign-in method > aktifkan Email/Password.
3. Firebase Console > Firestore Database > Create database.
4. Firestore Rules: salin isi firestore.rules ke tab Rules lalu Publish.
5. Upload seluruh isi folder ini ke GitHub dan import repository di Netlify, atau drag folder ke Netlify Drop.
6. Tambahkan domain Netlify ke Firebase Authentication > Settings > Authorized domains.

LOGIN / REGISTER / LUPA PASSWORD
Firebase Authentication Email/Password mengurus login, pendaftaran, dan email reset password.

ADMIN
Pendaftaran biasa selalu membuat role customer. Untuk menetapkan admin pertama, setelah akun admin didaftarkan, buka Firestore Console > users > dokumen dengan UID akun tersebut, ubah field role menjadi string "admin". Jangan membuat fitur ubah role dari frontend.

ORDER
Checkout menyimpan pesanan Firestore setelah login. Pembayaran masih belum otomatis. Jangan tandai pesanan paid hanya karena user membuka URL Kipay.

KIPAY
URL publik Kipay disetel sebagai tujuan halaman pembayaran. Fungsi netlify/functions/kipay-webhook.js sengaja belum menerima/menyetujui transaksi. Perlu dokumentasi resmi Kipay untuk format payload, signature, event, dan endpoint verifikasi sebelum webhook dapat mengubah status order.
Jangan simpan secret Kipay di file frontend. Simpan secret sebagai Netlify Environment Variable.

KONFIGURASI TOKO
Edit daftar produk dan harga di app.js. Ganti ADMIN_WHATSAPP di app.js dengan nomor admin format 62.

CATATAN
Jangan gunakan local demo untuk transaksi riil sebelum aturan Firestore, verifikasi pembayaran server-side, idempotensi webhook, dan pengujian selesai.


PEMBARUAN KIPAY: Lihat README_KIPAY_PRODUCTION.txt. Endpoint checkout menggunakan KiPay SNAP API. Kredensial SNAP Production wajib dipasang sebagai KIPAY_SNAP_CLIENT_KEY dan KIPAY_SNAP_CLIENT_SECRET di Netlify. Webhook lama belum dimigrasikan ke SNAP.
