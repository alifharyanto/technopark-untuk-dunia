# Untuk Dunia

Website katalog dan layanan service IT berbasis Next.js.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Dashboard operasional tersedia di `/admin`.

Untuk mencoba scan QR dari ponsel pada Wi-Fi lokal yang sama, jalankan `npm run dev -- --hostname 0.0.0.0`, lalu akses alamat IP komputer tersebut dari ponsel.

## Fitur

- Beranda brand, informasi workshop, dan tiga produk/layanan unggulan.
- Katalog yang dapat dicari dan difilter berdasarkan kategori.
- Form booking untuk antar ke workshop atau panggilan teknisi, termasuk unggahan foto/video.
- Kode booking dan QR untuk membuka ringkasan serta detail kendala.
- Dashboard ringkasan harian, bulanan, dan tahunan; pengelolaan status booking dan katalog.

## Catatan penyimpanan

Data katalog, booking, status, lampiran, dan riwayat login disimpan di MySQL menggunakan `mysql2`. Jalankan server MySQL lokal, salin `.env.example` menjadi `.env.local` (PowerShell: `Copy-Item .env.example .env.local`), lalu sesuaikan kredensialnya. Konfigurasi MySQL mencakup host, port, username, password, dan nama database (`MYSQL_*`).

```env
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=password_mysql_anda
MYSQL_DATABASE=untuk_dunia
ADMIN_USERNAME=admin
ADMIN_PASSWORD=password-admin-minimal-12-karakter
ADMIN_SESSION_SECRET=isi-dengan-secret-acak-minimal-32-byte
```

Database `untuk_dunia` dibuat otomatis lebih dulu oleh `lib/db.ts` saat API pertama kali digunakan, lalu tabel dan data katalog contoh dibuat dari file SQL di `db/migrations/`. Akun MySQL harus memiliki izin membuat database dan tabel. Jika kredensial/server belum tersedia, API menampilkan pesan bahwa MySQL belum siap; mulai ulang server Next.js setelah MySQL aktif.

Atur `ADMIN_USERNAME`, `ADMIN_PASSWORD` (minimal 12 karakter), dan `ADMIN_SESSION_SECRET` sebelum login. Buat secret acak di PowerShell dengan `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` lalu simpan hasilnya sebagai `ADMIN_SESSION_SECRET`. Jangan memakai contoh password di atas untuk penggunaan nyata. Setelah mengubah `.env.local`, mulai ulang Next.js. Cookie sesi admin bersifat HttpOnly, SameSite Strict, dan berlaku 8 jam; login dicatat di migration `003_admin_login_history.sql`, dengan pembatasan setelah 10 percobaan gagal dari alamat IP dalam 15 menit. Riwayat dapat dilihat dari menu **Riwayat login**.

QR pada tanda terima mengarah ke `/admin/page/booking/[id]/detail`. Staf dapat login melalui `/admin/login`, lalu membuka menu **Scan QR** untuk memindai dengan kamera. Akses kamera memerlukan HTTPS atau `localhost` dan izin browser. Gunakan alamat website lokal yang sama saat membuka booking dan memindai QR dari perangkat staf di jaringan yang sama. Di balik reverse proxy, pastikan proxy tepercaya mengatur ulang header `X-Forwarded-For`; aplikasi menggunakannya untuk mencatat IP login.

Dashboard, detail booking internal, riwayat login, dan endpoint perubahan booking/katalog kini memerlukan sesi admin. Meskipun demikian, aplikasi belum memiliki perlindungan tambahan seperti HTTPS otomatis, manajemen banyak akun, atau pemulihan password; jangan membuka server ke internet publik tanpa konfigurasi deployment yang aman.

Foto booking dikompres sebelum disimpan; video dibatasi 800 KB dan maksimal tiga lampiran per booking. Gambar katalog diunggah sebagai JPG, PNG, atau WebP (maksimal 5 MB) dan disimpan di `public/uploads/catalog/`; database menyimpan alamat file gambarnya.

Komponen UI yang dapat disunting terpisah berada di `components/`, halaman inti tetap berada di `app/`, API berada di `app/api/v1/`, dan seluruh skema SQL berada di `db/migrations/`.

## Pemeriksaan

```bash
npm run lint
npm run build
```
