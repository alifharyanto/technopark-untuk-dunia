-- Migration 014: Tambah kolom creator_unit (Unit pembuat karya dalam teks) pada tabel karya
SET @has_creator_unit = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'karya' AND COLUMN_NAME = 'creator_unit'
);
SET @sql_creator_unit = IF(
  @has_creator_unit = 0,
  'ALTER TABLE karya ADD COLUMN creator_unit VARCHAR(100) NOT NULL DEFAULT \'\' AFTER creator_class',
  'SELECT 1'
);
PREPARE stmt_creator_unit FROM @sql_creator_unit;
EXECUTE stmt_creator_unit;
DEALLOCATE PREPARE stmt_creator_unit;
