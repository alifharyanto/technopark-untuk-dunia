CREATE TABLE IF NOT EXISTS admin_password_rotations (
  admin_user_id INT UNSIGNED NOT NULL,
  mode ENUM('default', 'random') NOT NULL DEFAULT 'default',
  cycle_start CHAR(10) NOT NULL,
  password_plain VARCHAR(255) NOT NULL DEFAULT '',
  password_hash VARCHAR(255) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (admin_user_id)
);
