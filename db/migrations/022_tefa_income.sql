-- 022_tefa_income.sql
-- Menambahkan tabel periode dan rincian pembagian income petugas TEFA

CREATE TABLE IF NOT EXISTS tefa_income_periods (
  id INT AUTO_INCREMENT PRIMARY KEY,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  net_balance BIGINT NOT NULL DEFAULT 0,
  total_capital BIGINT NOT NULL DEFAULT 0,
  total_distributed BIGINT NOT NULL DEFAULT 0,
  notes VARCHAR(255) DEFAULT '',
  recorded_by VARCHAR(100) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_period_range (period_start, period_end),
  INDEX idx_period_dates (period_start, period_end)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tefa_income_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  period_id INT NOT NULL,
  officer_name VARCHAR(100) NOT NULL,
  days_present INT NOT NULL DEFAULT 0,
  total_days INT NOT NULL DEFAULT 3,
  performance_percent DECIMAL(5,2) NOT NULL DEFAULT 100.00,
  capital_amount BIGINT NOT NULL DEFAULT 0,
  weighted_score DECIMAL(10,4) NOT NULL DEFAULT 0.0000,
  profit_share BIGINT NOT NULL DEFAULT 0,
  total_income BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_period_officer (period_id, officer_name),
  INDEX idx_period_id (period_id),
  CONSTRAINT fk_tefa_income_period FOREIGN KEY (period_id) REFERENCES tefa_income_periods(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
