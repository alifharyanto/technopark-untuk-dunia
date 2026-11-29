-- ============================================
-- Untuk Dunia - Full TiDB / MySQL Schema
-- ============================================
-- Jalankan sekali pada database TiDB baru.

CREATE DATABASE IF NOT EXISTS untuk_dunia
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE untuk_dunia;

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(255) NOT NULL PRIMARY KEY,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS catalog (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  slug VARCHAR(140) NOT NULL,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL,
  price BIGINT UNSIGNED NOT NULL,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  category ENUM('Produk', 'Layanan') NOT NULL,
  image VARCHAR(2048) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_catalog_slug (slug),
  INDEX idx_catalog_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
  code VARCHAR(32) NOT NULL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  email VARCHAR(160) NOT NULL DEFAULT '',
  address VARCHAR(400) NOT NULL,
  problem VARCHAR(1500) NOT NULL,
  mode ENUM('workshop', 'visit') NOT NULL,
  media JSON NOT NULL,
  created_at DATETIME(3) NOT NULL,
  status ENUM('Menunggu', 'Dikonfirmasi', 'Siap diambil', 'Selesai', 'Dibatalkan') NOT NULL DEFAULT 'Menunggu',
  service_type ENUM('general', 'printing') NOT NULL DEFAULT 'general',
  class_name VARCHAR(100) NOT NULL DEFAULT '',
  major VARCHAR(100) NOT NULL DEFAULT '',
  whatsapp VARCHAR(25) NOT NULL DEFAULT '',
  print_description VARCHAR(1500) NOT NULL DEFAULT '',
  print_sheets INT UNSIGNED NOT NULL DEFAULT 0,
  print_unit_price BIGINT UNSIGNED NOT NULL DEFAULT 2000,
  print_total_price BIGINT UNSIGNED NOT NULL DEFAULT 0,
  color_mode VARCHAR(50) NOT NULL DEFAULT 'Berwarna',
  cancellation_reason VARCHAR(500) NOT NULL DEFAULT '',
  INDEX idx_bookings_created_at (created_at),
  INDEX idx_bookings_status (status),
  INDEX idx_bookings_service_type_created_at (service_type, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_login_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL,
  ip_address VARCHAR(45) NOT NULL,
  user_agent VARCHAR(512) NOT NULL DEFAULT '',
  success BOOLEAN NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_admin_login_ip_created (ip_address, success, created_at),
  INDEX idx_admin_login_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  password_plain VARCHAR(255) NOT NULL DEFAULT '',
  role ENUM('superadmin', 'admin_tefa') NOT NULL DEFAULT 'admin_tefa',
  class_name VARCHAR(100) NOT NULL DEFAULT '',
  status ENUM('active', 'blocked') NOT NULL DEFAULT 'active',
  permissions JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_admin_users_role_status (role, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  contact_method ENUM('email', 'whatsapp') NOT NULL,
  contact_value VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_contact_messages_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS finance_transactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  type ENUM('income', 'expense') NOT NULL,
  amount BIGINT UNSIGNED NOT NULL,
  description VARCHAR(500) NOT NULL,
  attachment VARCHAR(100) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_finance_transactions_created_at (created_at),
  INDEX idx_finance_transactions_type_created_at (type, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS karya (
  id CHAR(36) NOT NULL PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  slug VARCHAR(180) NOT NULL,
  summary VARCHAR(320) NOT NULL,
  content TEXT NOT NULL,
  cover_image VARCHAR(2048) NULL,
  category VARCHAR(80) NOT NULL,
  creator_name VARCHAR(120) NOT NULL DEFAULT '',
  creator_team VARCHAR(120) NOT NULL DEFAULT '',
  creator_class VARCHAR(60) NOT NULL DEFAULT '',
  creator_unit VARCHAR(100) NOT NULL DEFAULT '',
  creator_batch VARCHAR(40) NOT NULL DEFAULT '',
  project_date DATE NULL,
  status ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_karya_slug (slug),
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

CREATE TABLE IF NOT EXISTS catalog_orders (
  code VARCHAR(32) NOT NULL PRIMARY KEY,
  catalog_id VARCHAR(64) NOT NULL,
  item_name VARCHAR(100) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price BIGINT UNSIGNED NOT NULL,
  total_price BIGINT UNSIGNED NOT NULL,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  address VARCHAR(400) NOT NULL,
  note VARCHAR(1500) NOT NULL DEFAULT '',
  ip_address VARCHAR(45) NOT NULL DEFAULT 'unknown',
  user_agent VARCHAR(512) NOT NULL DEFAULT '',
  payment_method ENUM('Bayar di tempat') NOT NULL DEFAULT 'Bayar di tempat',
  status ENUM('Menunggu', 'Diproses', 'Selesai', 'Dibatalkan') NOT NULL DEFAULT 'Menunggu',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_catalog_orders_status (status),
  INDEX idx_catalog_orders_created_at (created_at),
  CONSTRAINT fk_catalog_orders_catalog
    FOREIGN KEY (catalog_id) REFERENCES catalog(id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO catalog
  (id, slug, name, description, price, stock, category, image)
VALUES
  ('laptop-pro', 'laptop-pro-14', 'Laptop Pro 14', 'Laptop performa tinggi untuk kerja kreatif dan produktivitas harian.', 12990000, 4, 'Produk', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1000&q=85'),
  ('ssd-nvme', 'ssd-nvme-1tb', 'SSD NVMe 1TB', 'Penyimpanan generasi terbaru, cepat dan andal untuk sistem Anda.', 1499000, 12, 'Produk', 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=1000&q=85'),
  ('ram-upgrade', 'upgrade-ram', 'Upgrade RAM', 'Upgrade kapasitas RAM dan optimasi performa perangkat.', 350000, 20, 'Layanan', 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=1000&q=85'),
  ('diagnostic', 'diagnostik-perangkat', 'Diagnostik Perangkat', 'Pemeriksaan menyeluruh untuk menemukan sumber masalah perangkat.', 75000, 0, 'Layanan', 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=1000&q=85'),
  ('router-wifi', 'router-wi-fi-6', 'Router Wi-Fi 6', 'Koneksi lebih stabil untuk rumah dan ruang kerja modern.', 890000, 7, 'Produk', 'https://images.unsplash.com/photo-1606904825846-647eb07f5be2?auto=format&fit=crop&w=1000&q=85'),
  ('printing', 'printing', 'Printing', 'Cetak dokumen dan gambar untuk keperluan sekolah. Harga Rp2.000 per lembar.', 2000, 999999, 'Layanan', 'https://images.unsplash.com/photo-1586074299757-dc655f18518c?auto=format&fit=crop&w=1000&q=85')
ON DUPLICATE KEY UPDATE
  slug = VALUES(slug),
  name = VALUES(name),
  description = VALUES(description),
  price = VALUES(price),
  stock = VALUES(stock),
  category = VALUES(category),
  image = VALUES(image);

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(100) NOT NULL PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS booking_ratings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(64) NOT NULL,
  token VARCHAR(64) NOT NULL UNIQUE,
  rating TINYINT UNSIGNED NULL,
  review TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  rated_at TIMESTAMP NULL,
  INDEX idx_booking_code (booking_code),
  INDEX idx_token (token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tefa_officers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  class_unit VARCHAR(100) DEFAULT '',
  phone VARCHAR(25) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tefa_attendance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  officer_name VARCHAR(100) NOT NULL,
  date DATE NOT NULL,
  status ENUM('hadir', 'izin', 'sakit', 'alfa') NOT NULL DEFAULT 'hadir',
  notes VARCHAR(255) DEFAULT '',
  recorded_by VARCHAR(100) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_officer_date (officer_name, date),
  INDEX idx_date (date),
  INDEX idx_officer (officer_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO app_settings (setting_key, setting_value)
VALUES ('admin_whatsapp_phone', '6285899022094')
ON DUPLICATE KEY UPDATE setting_key = setting_key;


INSERT INTO karya
  (id, title, slug, summary, content, cover_image, category, project_date, status, display_order)
VALUES
  ('7c1d8f8a-1e7a-4a43-92dc-20fc93b8ca01', 'Rakit PC Editing 4K untuk studio kreator di Cibinong', 'rakit-pc-editing-4k-studio-kreator-cibinong', 'PC rakitan untuk alur editing video 4K dengan anggaran yang disepakati sejak awal.', 'Tim menyusun konfigurasi berdasarkan aplikasi editing yang digunakan dan batas anggaran studio. Setiap komponen diuji sebelum perangkat diserahkan, lalu pengaturan awal dijelaskan langsung kepada pemilik.', NULL, 'Rakit PC', NULL, 'draft', 1),
  ('7c1d8f8a-1e7a-4a43-92dc-20fc93b8ca02', 'Ganti layar & engsel Lenovo ThinkPad T480', 'ganti-layar-engsel-lenovo-thinkpad-t480', 'Perbaikan layar dan engsel agar ThinkPad kembali nyaman digunakan untuk bekerja.', 'Pemeriksaan menemukan panel retak dan engsel yang longgar. Panel pengganti dipasang setelah konfirmasi pelanggan, kemudian engsel, kamera, dan fungsi layar diuji kembali.', NULL, 'Perbaikan laptop', NULL, 'draft', 2),
  ('7c1d8f8a-1e7a-4a43-92dc-20fc93b8ca03', 'Instalasi jaringan WiFi mesh untuk kos 12 kamar di Bojonggede', 'instalasi-jaringan-wifi-mesh-kos-12-kamar-bojonggede', 'Penataan titik akses untuk memperluas jangkauan WiFi di area kos bertingkat.', 'Survey lokasi digunakan untuk menentukan posisi perangkat dan jalur kabel yang rapi. Setelah instalasi, tim menguji koneksi di kamar dan area bersama serta menyerahkan panduan pengelolaan jaringan.', NULL, 'Jaringan', NULL, 'draft', 3)
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  summary = VALUES(summary),
  content = VALUES(content),
  category = VALUES(category),
  status = VALUES(status),
  display_order = VALUES(display_order);

INSERT INTO schema_migrations (version) VALUES
  ('001_initial_schema.sql'),
  ('002_seed_catalog.sql'),
  ('003_admin_login_history.sql'),
  ('004_contact_messages.sql'),
  ('005_finance_transactions.sql'),
  ('006_karya.sql'),
  ('007_catalog_orders.sql'),
  ('008_catalog_order_request_metadata.sql'),
  ('009_printing_bookings.sql'),
  ('010_printing_contact_details.sql'),
  ('011_printing_status_and_cancellation.sql'),
  ('tidb_full_schema.sql')
ON DUPLICATE KEY UPDATE applied_at = CURRENT_TIMESTAMP;
