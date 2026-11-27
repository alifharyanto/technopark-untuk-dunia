ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS password_plain VARCHAR(255) NOT NULL DEFAULT '' AFTER password_hash;
