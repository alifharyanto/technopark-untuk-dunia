-- Migration 012: Tambah kolom cancellation_reason untuk mencatat alasan pembatalan pesanan / booking printing
SET @has_cancellation_reason = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'cancellation_reason'
);
SET @sql_cancellation_reason = IF(
  @has_cancellation_reason = 0,
  'ALTER TABLE bookings ADD COLUMN cancellation_reason VARCHAR(500) NOT NULL DEFAULT \'\' AFTER print_total_price',
  'SELECT 1'
);
PREPARE statement FROM @sql_cancellation_reason;
EXECUTE statement;
DEALLOCATE PREPARE statement;
