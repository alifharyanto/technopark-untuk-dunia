# Lanjutan Pekerjaan UI Untuk Dunia

Tugas ini adalah lanjutan percakapan pengerjaan frontend. JANGAN mengulang Fase 0, jangan mengulang audit proyek, dan jangan mengulang pemetaan desain yang sudah selesai.

## Status saat ini

- Fase 0 selesai: audit proyek dan seluruh folder Stitch telah dibuat.
- Fase 1 selesai: font DM Sans/Space Grotesk serta token Stitch/Next Tailwind 4 sudah ditambahkan.
- Fase 2 selesai: navbar, drawer mobile, brand, dan footer publik sudah dibentuk.
- Fase 3 selesai: Beranda, Tentang, Katalog, Detail Katalog, Karya, Detail Karya, dan Kontak sudah direstyle.
- Fase 4 berjalan parsial: timeline status sudah ditambahkan pada konfirmasi booking, pesanan, dan printing tanpa mengubah handler/endpoint.
- Fase 5 berjalan parsial: logo sidebar, logo login, dan scaffold admin sudah diperbaiki. Halaman admin besar masih perlu restyle menyeluruh.
- Fase 6 berjalan parsial: lint penuh dan 13 test lulus. Build belum dipastikan lagi setelah koreksi terakhir pada preview gambar admin; pemeriksaan viewport dan visual belum selesai.

## Bukti verifikasi terakhir

- `npm run lint`: lulus tanpa warning/error setelah koreksi akhir.
- `npm test`: lulus 13/13 test.
- Build sebelumnya lulus, tetapi jalankan ulang karena ada perubahan post-build pada preview gambar admin dan import.
- Server lokal lama yang valid: http://localhost:3000.
- Tidak ada browser page yang dibagikan pada sesi sebelumnya. Pemeriksaan screenshot/viewport Playwright belum benar-benar dilakukan.

## Baca terlebih dahulu

1. `.github/prompt/design-ui-ux/stitch_untuk_dunia_design_system/DESIGN.md`
2. Seluruh `code.html` dan `screen.png` pada tujuh folder Stitch.
3. `UI_PROGRESS.md`
4. `AGENTS.md`
5. `package.json`
6. `app/globals.css`
7. Dokumentasi Next 16 yang relevan di `node_modules/next/dist/docs/`, terutama App Router, layouts/pages, metadata, next/image, next/font, Tailwind CSS 4, loading/error, dan production checklist.

## Perintah lanjutan

Kerjakan Fase 4, 5, dan 6 secara end-to-end. Setelah setiap kelompok halaman selesai, perbarui `UI_PROGRESS.md` dan buat ringkasan singkat file yang berubah.

### Fase 4: booking dan pemesanan via QR

Selesaikan tampilan:

- `/booking`
- `/booking/[code]`
- `/checkout/[slug]`
- `/checkout/order/[code]`
- `/print/detail/booking`
- `/print/detail/booking/[code]`

Gunakan halaman yang sudah ada sebagai pemilik state dan handler. Jangan membuat endpoint, route, field, status, atau kontrak data baru. Pertahankan:

- upload dan kompresi lampiran booking
- metode `workshop` dan `visit`
- `addBooking`, `fetchPublicBooking`, dan redirect ke `/booking/[code]`
- quantity, harga, stok, `createCatalogOrder`, dan redirect checkout
- upload printing dan `addPrintingBooking`
- QR staf menuju route admin detail yang sudah ada
- state loading, error, success, disabled, dan validasi saat submit

Gunakan Stepper untuk timeline status yang dapat dibaca dari status existing. Prioritaskan mobile 375px, lalu desktop.

### Fase 5: restyle admin

Restyle halaman admin satu per satu tanpa mengubah struktur menu atau route internal:

- Dashboard
- Katalog
- Karya
- Booking
- Pesanan
- Laporan booking
- Laporan pesanan
- Keuangan
- Laporan keuangan
- Pesan kontak
- Scan QR
- Riwayat login
- Login admin
- Detail booking
- Detail pesanan

Pertahankan nama menu dan urutan sidebar:

1. UTAMA: Dashboard, Katalog, Karya
2. SERVICE: Booking, Pesanan, Laporan booking, Laporan pesanan
3. KEUANGAN: Keuangan, Laporan
4. KOMUNIKASI: Pesan kontak
5. ALAT: Scan QR
6. KEAMANAN: Riwayat login

Pertahankan profil admin, tombol logout, tombol "Buat booking", auth guard, fetch API, mutation, filter, sort, pagination, drawer/sheet, export, dan permission. Perbaiki juga:

- logo rusak atau alt text tampil
- ruang kosong berlebih di bawah logo
- hierarki sub-menu Laporan
- sidebar mobile
- topbar breadcrumb/search/notifikasi
- tabel, filter, badge status, drawer detail, form, scanner, dan keuangan

### Fase 6: polish dan verifikasi

Pastikan:

- tidak ada horizontal scroll pada 375px, 768px, 1024px, dan 1440px
- target sentuh minimum 44px pada mobile
- kontras, fokus keyboard, label form, aria, dan heading hierarchy benar
- next/image dipakai untuk gambar lokal/remote yang sudah diizinkan
- loading skeleton, empty state, dan error state tidak menggeser layout secara berlebihan
- no Lorem ipsum dan semua copy UI berbahasa Indonesia
- metadata dan Open Graph tetap benar
- route/slug existing tidak berubah
- tidak ada dependency baru

## Validasi wajib

Jalankan secara berurutan:

1. `npm run build`
2. `npm run lint`
3. `npm test`
4. `npx --no-install next internal agent-feedback-instructions`

Perbaiki semua error yang disebabkan oleh pekerjaan UI. Warning yang sudah ada harus dipisahkan dari regression baru.

## Visual verification

Gunakan browser/Playwright bila tersedia. Buka `http://localhost:3000` atau server aktif lain yang benar.

Pemeriksaan minimal:

- homepage desktop dan mobile
- tentang
- katalog list dan detail
- karya list dan detail
- kontak
- booking dan konfirmasi
- checkout dan konfirmasi pesanan
- login dan dashboard admin
- detail booking/pesanan

Jika browser tool tidak tersedia, jangan mengarang hasil screenshot. Catat jelas bahwa pemeriksaan interaktif belum dapat dilakukan.

## Batas keras

- Jangan ubah API route, server action, database, ORM, skema, middleware auth, env, field, endpoint, permission, atau validasi backend.
- Jangan ubah route/slug.
- Jangan hapus fitur existing.
- Jangan menebak tampilan dari HTML Stitch bila screen.png tidak tersedia.
- Jangan menambahkan library berat.
- `lucide-react`, framer-motion secukupnya, dan next/font boleh dipakai tanpa install tambahan.
- Gunakan komponen existing; jangan membuat duplikasi component untuk hal yang sudah ada.

## Penutupan pekerjaan

Saat selesai:

- perbarui `UI_PROGRESS.md`
- daftar file yang dibuat/diubah
- sebutkan hal backend yang sengaja tidak diubah
- tampilkan hasil build/lint/test
- tampilkan perbedaan visual yang tersisa
- tampilkan URL server yang dapat dicoba
- jangan menyatakan pixel-perfect jika belum ada screenshot comparison yang benar
