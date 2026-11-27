-- Migration 011: Perbarui tipe ENUM kolom status pada tabel bookings
-- Mendukung tahapan status baru: 'Siap diambil' untuk antrean printing dan 'Dibatalkan' untuk pembatalan/timeout
ALTER TABLE bookings
  MODIFY COLUMN status ENUM('Menunggu', 'Dikonfirmasi', 'Siap diambil', 'Selesai', 'Dibatalkan') NOT NULL DEFAULT 'Menunggu';
