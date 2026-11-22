CREATE TABLE IF NOT EXISTS karya (
  id CHAR(36) NOT NULL PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  summary VARCHAR(320) NOT NULL,
  content TEXT NOT NULL,
  cover_image VARCHAR(2048) NULL,
  category VARCHAR(80) NOT NULL,
  project_date DATE NULL,
  status ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_karya_public_order (status, display_order, project_date),
  INDEX idx_karya_updated_at (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS karya_slug_redirects (
  old_slug VARCHAR(180) NOT NULL PRIMARY KEY,
  karya_id CHAR(36) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_karya_slug_redirects_karya
    FOREIGN KEY (karya_id) REFERENCES karya(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO karya
  (id, title, slug, summary, content, category, status, display_order)
VALUES
  (
    '7c1d8f8a-1e7a-4a43-92dc-20fc93b8ca01',
    'Rakit PC Editing 4K untuk studio kreator di Cibinong',
    'rakit-pc-editing-4k-studio-kreator-cibinong',
    'PC rakitan untuk alur editing video 4K dengan anggaran yang disepakati sejak awal.',
    'Tim menyusun konfigurasi berdasarkan aplikasi editing yang digunakan dan batas anggaran studio. Setiap komponen diuji sebelum perangkat diserahkan, lalu pengaturan awal dijelaskan langsung kepada pemilik.',
    'Rakit PC',
    'draft',
    1
  ),
  (
    '7c1d8f8a-1e7a-4a43-92dc-20fc93b8ca02',
    'Ganti layar & engsel Lenovo ThinkPad T480',
    'ganti-layar-engsel-lenovo-thinkpad-t480',
    'Perbaikan layar dan engsel agar ThinkPad kembali nyaman digunakan untuk bekerja.',
    'Pemeriksaan menemukan panel retak dan engsel yang longgar. Panel pengganti dipasang setelah konfirmasi pelanggan, kemudian engsel, kamera, dan fungsi layar diuji kembali.',
    'Perbaikan laptop',
    'draft',
    2
  ),
  (
    '7c1d8f8a-1e7a-4a43-92dc-20fc93b8ca03',
    'Instalasi jaringan WiFi mesh untuk kos 12 kamar di Bojonggede',
    'instalasi-jaringan-wifi-mesh-kos-12-kamar-bojonggede',
    'Penataan titik akses untuk memperluas jangkauan WiFi di area kos bertingkat.',
    'Survey lokasi digunakan untuk menentukan posisi perangkat dan jalur kabel yang rapi. Setelah instalasi, tim menguji koneksi di kamar dan area bersama serta menyerahkan panduan pengelolaan jaringan.',
    'Jaringan',
    'draft',
    3
  );
