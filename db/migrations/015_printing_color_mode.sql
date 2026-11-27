-- Migration 015: Add color_mode column to bookings table for printing service
SET @has_color_mode = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'color_mode'
);
SET @sql_color_mode = IF(
  @has_color_mode = 0,
  'ALTER TABLE bookings ADD COLUMN color_mode VARCHAR(50) NOT NULL DEFAULT ''Berwarna'' AFTER print_total_price',
  'SELECT 1'
);
PREPARE stmt_color_mode FROM @sql_color_mode;
EXECUTE stmt_color_mode;
DEALLOCATE PREPARE stmt_color_mode;
