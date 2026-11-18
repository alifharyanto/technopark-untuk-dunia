CREATE DATABASE IF NOT EXISTS untuk_dunia
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE untuk_dunia;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(255) NOT NULL PRIMARY KEY,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS catalog (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL,
  price BIGINT UNSIGNED NOT NULL,
  category ENUM('Produk', 'Layanan') NOT NULL,
  image VARCHAR(2048) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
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
  status ENUM('Menunggu', 'Dikonfirmasi', 'Selesai') NOT NULL DEFAULT 'Menunggu',
  INDEX idx_bookings_created_at (created_at),
  INDEX idx_bookings_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;