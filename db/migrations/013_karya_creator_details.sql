-- Migration 013: Tambah data pembuat karya (nama siswa, kelas, angkatan) pada tabel karya
SET @has_creator_name = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'karya' AND COLUMN_NAME = 'creator_name'
);
SET @sql_creator_name = IF(
  @has_creator_name = 0,
  'ALTER TABLE karya ADD COLUMN creator_name VARCHAR(120) NOT NULL DEFAULT \'\' AFTER category',
  'SELECT 1'
);
PREPARE stmt_creator_name FROM @sql_creator_name;
EXECUTE stmt_creator_name;
DEALLOCATE PREPARE stmt_creator_name;

SET @has_creator_class = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'karya' AND COLUMN_NAME = 'creator_class'
);
SET @sql_creator_class = IF(
  @has_creator_class = 0,
  'ALTER TABLE karya ADD COLUMN creator_class VARCHAR(60) NOT NULL DEFAULT \'\' AFTER creator_name',
  'SELECT 1'
);
PREPARE stmt_creator_class FROM @sql_creator_class;
EXECUTE stmt_creator_class;
DEALLOCATE PREPARE stmt_creator_class;

SET @has_creator_batch = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'karya' AND COLUMN_NAME = 'creator_batch'
);
SET @sql_creator_batch = IF(
  @has_creator_batch = 0,
  'ALTER TABLE karya ADD COLUMN creator_batch VARCHAR(40) NOT NULL DEFAULT \'\' AFTER creator_class',
  'SELECT 1'
);
PREPARE stmt_creator_batch FROM @sql_creator_batch;
EXECUTE stmt_creator_batch;
DEALLOCATE PREPARE stmt_creator_batch;
