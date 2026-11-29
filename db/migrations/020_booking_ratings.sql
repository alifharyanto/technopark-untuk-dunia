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
