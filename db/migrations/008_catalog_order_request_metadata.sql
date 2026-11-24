SET @has_order_ip = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'catalog_orders'
    AND COLUMN_NAME = 'ip_address'
);
SET @sql_order_ip = IF(
  @has_order_ip = 0,
  'ALTER TABLE catalog_orders ADD COLUMN ip_address VARCHAR(45) NOT NULL DEFAULT ''unknown'' AFTER note',
  'SELECT 1'
);
PREPARE statement FROM @sql_order_ip;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @has_order_agent = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'catalog_orders'
    AND COLUMN_NAME = 'user_agent'
);
SET @sql_order_agent = IF(
  @has_order_agent = 0,
  'ALTER TABLE catalog_orders ADD COLUMN user_agent VARCHAR(512) NOT NULL DEFAULT '''' AFTER ip_address',
  'SELECT 1'
);
PREPARE statement FROM @sql_order_agent;
EXECUTE statement;
DEALLOCATE PREPARE statement;
