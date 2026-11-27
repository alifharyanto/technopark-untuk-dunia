-- Migration 016: Admin Users and Role-based Permissions
-- Tabel admin_users untuk multi-akun (Superadmin & Admin Tefa)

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

-- Dukungan migrasi jika tabel admin_users telah dibuat sebelumnya:
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS password_plain VARCHAR(255) NOT NULL DEFAULT '' AFTER password_hash;

