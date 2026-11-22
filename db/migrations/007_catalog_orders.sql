SET @has_catalog_slug = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'catalog'
    AND COLUMN_NAME = 'slug'
);
SET @sql_catalog_slug = IF(
  @has_catalog_slug = 0,
  'ALTER TABLE catalog ADD COLUMN slug VARCHAR(140) NULL AFTER id',
  'SELECT 1'
);
PREPARE statement FROM @sql_catalog_slug;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @has_catalog_stock = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'catalog'
    AND COLUMN_NAME = 'stock'
);
SET @sql_catalog_stock = IF(
  @has_catalog_stock = 0,
  'ALTER TABLE catalog ADD COLUMN stock INT UNSIGNED NOT NULL DEFAULT 0 AFTER price',
  'SELECT 1'
);
PREPARE statement FROM @sql_catalog_stock;
EXECUTE statement;
DEALLOCATE PREPARE statement;

UPDATE catalog SET slug = id WHERE slug IS NULL OR slug = '';
ALTER TABLE catalog MODIFY slug VARCHAR(140) NOT NULL;

SET @has_catalog_slug_index = (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'catalog'
    AND INDEX_NAME = 'uq_catalog_slug'
);
SET @sql_catalog_slug_index = IF(
  @has_catalog_slug_index = 0,
  'CREATE UNIQUE INDEX uq_catalog_slug ON catalog (slug)',
  'SELECT 1'
);
PREPARE statement FROM @sql_catalog_slug_index;
EXECUTE statement;
DEALLOCATE PREPARE statement;

CREATE TABLE IF NOT EXISTS catalog_orders (
  code VARCHAR(32) NOT NULL PRIMARY KEY,
  catalog_id VARCHAR(64) NOT NULL,
  item_name VARCHAR(100) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price BIGINT UNSIGNED NOT NULL,
  total_price BIGINT UNSIGNED NOT NULL,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  address VARCHAR(400) NOT NULL,
  note VARCHAR(1500) NOT NULL DEFAULT '',
  payment_method ENUM('Bayar di tempat') NOT NULL DEFAULT 'Bayar di tempat',
  status ENUM('Menunggu', 'Diproses', 'Selesai', 'Dibatalkan') NOT NULL DEFAULT 'Menunggu',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_catalog_orders_status (status),
  INDEX idx_catalog_orders_created_at (created_at),
  CONSTRAINT fk_catalog_orders_catalog
    FOREIGN KEY (catalog_id) REFERENCES catalog(id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
