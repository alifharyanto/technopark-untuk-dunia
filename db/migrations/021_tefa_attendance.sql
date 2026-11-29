-- 021_tefa_attendance.sql
-- Menambahkan tabel petugas TEFA dan absensi petugas

CREATE TABLE IF NOT EXISTS tefa_officers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  class_unit VARCHAR(100) DEFAULT '',
  phone VARCHAR(25) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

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
);
