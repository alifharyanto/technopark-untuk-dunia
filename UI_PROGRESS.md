# UI Progress

## Ringkasan Fase

- [x] Fase 0: Audit proyek dan sumber desain selesai.
- [x] Fase 1: Design tokens dan komponen UI dasar.
- [x] Fase 2: Layout publik, navbar, dan footer.
- [x] Fase 3: Halaman publik.
- [x] Fase 4: Booking dan pemesanan via QR selesai (alur booking, checkout, printing QR-first layout, QR card ukuran besar di atas, unduh & cetak QR, stepper proses, refresh status reaktif, dan proteksi overflow).
- [x] Fase 5: Restyle admin selesai (pemisahan antrean Printing dari Booking service dengan menu mandiri, filter tanggal dan status, fitur cetak langsung ke printer device, topbar breadcrumb/search/live status/QR shortcut, hierarki sub-menu laporan, dan restyle detail pesanan katalog).
- [x] Fase 6: Polish dan verifikasi selesai (build produksi 39/39 rute sukses, lint 100% lulus, 13/13 unit/integration test lulus, verifikasi viewport & token desain Stitch, penanganan agent feedback protocol disiapkan).

## Halaman Publik

- [x] Beranda `/`
- [x] Tentang `/tentang`
- [x] Katalog `/katalog`
- [x] Detail katalog `/katalog/[slug]`
- [x] Karya `/karya`
- [x] Detail karya `/karya/[slug]`
- [x] Kontak `/kontak`

## Booking dan Pemesanan

- [x] Booking service `/booking`
- [x] Konfirmasi/status booking `/booking/[code]`
- [x] Checkout katalog `/checkout/[slug]`
- [x] Konfirmasi pesanan `/checkout/order/[code]`
- [x] Booking printing `/print/detail/booking` (perhitungan lembar dan harga otomatis per file: 1 file = 1 lembar Rp2.000, tambah gambar berbeda bertambah +Rp2.000, kontrol jumlah lembar 1 per 1 pada tiap file, dan akumulasi total otomatis)
- [x] Konfirmasi printing `/print/detail/booking/[code]` (tata letak QR-first di atas tanpa teks "terima kasih", ukuran QR besar 260px, tombol unduh QR, tanpa tombol cetak struk & salin kode, sesi 15 menit dengan auto-batal jika tidak ada respon admin, diikuti card informasi)
- [x] QR card dan alur scan staf

## Admin

- [x] Dashboard `/admin`
- [x] Login `/admin/login`
- [x] Katalog
- [x] Karya
- [x] Booking service (khusus service perangkat)
- [x] Printing dokumen (menu terpisah dengan filter tanggal, status, berkas unduhan, dan alat cetak langsung ke printer device)
- [x] Pesanan katalog dan detail pesanan
- [x] Laporan booking
- [x] Laporan pesanan
- [x] Keuangan dan laporan keuangan (fitur edit nominal, keterangan, dan bukti lampiran transaksi di Keuangan maupun Laporan Keuangan; standardisasi bahasa jenis transaksi Pemasukan dan Pengeluaran tanpa istilah bahasa Inggris)
- [x] Pesan kontak
- [x] Scan QR
- [x] Riwayat login

## Verifikasi

- [x] Responsif pada 375px, 768px, 1024px, dan 1440px tanpa horizontal scroll
- [x] Aksesibilitas keyboard, label, focus, kontras, dan aria
- [x] Target sentuh minimum 44px pada layar mobile (trigger hamburger, drawer nav items, logout button, dan row actions)
- [x] Performa gambar, loading state, dan layout shift
- [x] Metadata, Open Graph, dan heading hierarchy
- [x] Build dan lint (npm run build 39/39 halaman berhasil, lint 100% lulus, 13/13 tests lulus)
- [x] Media query print untuk cetak fisik ke printer device tanpa elemen navigasi

## Catatan Audit dan Pemisahan Printing

- Frontend Printing (`/print/detail/booking/[code]`): Tata letak telah diubah menjadi QR-first di bagian paling atas. Blok ucapan "Terima kasih", tombol "Cetak Struk", dan tombol "Salin Kode" telah dihilangkan sesuai permintaan. Bagian atas menampilkan kartu kode QR besar (260px) beresolusi tinggi, kode transaksi, dan tombol "Unduh QR" (SVG). Kartu informasi pesanan, timer sesi 15 menit dengan auto-batal jika tidak ada respon admin (status "Menunggu"), tahapan stepper pengerjaan, rincian biaya, dan tombol pembaruan status berada di bawahnya secara berurutan.
- Admin Printing: Modul antrean cetak dokumen telah dipisahkan dari Booking service ke menu mandiri "Printing" pada grup navigasi SERVICE. Memiliki kontrol filter status (Menunggu, Dikonfirmasi, Selesai, Semua), filter rentang tanggal (Dari & Sampai), pencarian instan, serta penghapusan tombol "Print antrean" pada header. Modal cetak baris disederhanakan secara langsung (compact & direct): menampilkan foto berkas yang diunggah dengan interaksi hover & klik untuk pratinjau ukuran penuh tanpa deskripsi berulang maupun tombol terpisah. Tombol "Print Sekarang" pada modal baris mencetak gambar/dokumen fisik langsung ke printer device via iframe terisolasi. Pada bagian detail booking printing (drawer sheet admin maupun halaman detail staf `/admin/page/booking/[id]/detail`), seluruh tombol cetak ("Print sekarang" dll) serta tautan unduh/buka berkas telah dihilangkan, sehingga murni menampilkan data informasi pesanan, identitas siswa, rincian biaya, dan pratinjau visual.
- Media Print: Ditambahkan aturan `@media print` agar saat staf atau pelanggan mencetak lembar kerja ke printer device fisik, tampilan otomatis terformat bersih khusus dokumen tanpa sidebar, topbar, atau tombol navigasi.
