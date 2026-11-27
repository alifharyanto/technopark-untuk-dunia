-- Migration 018: Tambah kolom creator_team (Nama tim pembuat karya) pada tabel karya
SET @has_creator_team = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'karya' AND COLUMN_NAME = 'creator_team'
);
SET @sql_creator_team = IF(
  @has_creator_team = 0,
  'ALTER TABLE karya ADD COLUMN creator_team VARCHAR(120) NOT NULL DEFAULT \'\' AFTER creator_name',
  'SELECT 1'
);
PREPARE stmt_creator_team FROM @sql_creator_team;
EXECUTE stmt_creator_team;
DEALLOCATE PREPARE stmt_creator_team;
