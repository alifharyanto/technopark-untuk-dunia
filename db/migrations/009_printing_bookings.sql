SET @has_service_type = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'service_type'
);
SET @sql_service_type = IF(
  @has_service_type = 0,
  'ALTER TABLE bookings ADD COLUMN service_type ENUM(''general'', ''printing'') NOT NULL DEFAULT ''general'' AFTER status',
  'SELECT 1'
);
PREPARE statement FROM @sql_service_type;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @has_class_name = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'class_name'
);
SET @sql_class_name = IF(
  @has_class_name = 0,
  'ALTER TABLE bookings ADD COLUMN class_name VARCHAR(100) NOT NULL DEFAULT '''' AFTER service_type',
  'SELECT 1'
);
PREPARE statement FROM @sql_class_name;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @has_major = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'major'
);
SET @sql_major = IF(
  @has_major = 0,
  'ALTER TABLE bookings ADD COLUMN major VARCHAR(100) NOT NULL DEFAULT '''' AFTER class_name',
  'SELECT 1'
);
PREPARE statement FROM @sql_major;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @has_print_sheets = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'print_sheets'
);
SET @sql_print_sheets = IF(
  @has_print_sheets = 0,
  'ALTER TABLE bookings ADD COLUMN print_sheets INT UNSIGNED NOT NULL DEFAULT 0 AFTER major',
  'SELECT 1'
);
PREPARE statement FROM @sql_print_sheets;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @has_print_unit_price = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'print_unit_price'
);
SET @sql_print_unit_price = IF(
  @has_print_unit_price = 0,
  'ALTER TABLE bookings ADD COLUMN print_unit_price BIGINT UNSIGNED NOT NULL DEFAULT 2000 AFTER print_sheets',
  'SELECT 1'
);
PREPARE statement FROM @sql_print_unit_price;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @has_print_total_price = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'print_total_price'
);
SET @sql_print_total_price = IF(
  @has_print_total_price = 0,
  'ALTER TABLE bookings ADD COLUMN print_total_price BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER print_unit_price',
  'SELECT 1'
);
PREPARE statement FROM @sql_print_total_price;
EXECUTE statement;
DEALLOCATE PREPARE statement;

INSERT IGNORE INTO catalog (id, slug, name, description, price, stock, category, image)
VALUES (
  'printing',
  'printing',
  'Printing',
  'Cetak dokumen dan gambar untuk keperluan sekolah. Harga Rp2.000 per lembar.',
  2000,
  999999,
  'Layanan',
  'https://images.unsplash.com/photo-1586074299757-dc655f18518c?auto=format&fit=crop&w=1000&q=85'
);
