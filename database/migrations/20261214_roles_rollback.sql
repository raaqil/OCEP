USE ocep_db;
ALTER TABLE log_perubahan_role DROP FOREIGN KEY IF EXISTS fk_log_role_lama;
ALTER TABLE log_perubahan_role DROP FOREIGN KEY IF EXISTS fk_log_role_baru;
ALTER TABLE log_perubahan_role MODIFY role_lama VARCHAR(30) NOT NULL, MODIFY role_baru VARCHAR(30) NOT NULL;
UPDATE log_perubahan_role l JOIN roles r ON CAST(r.id_role AS CHAR)=l.role_lama SET l.role_lama=r.role_name;
UPDATE log_perubahan_role l JOIN roles r ON CAST(r.id_role AS CHAR)=l.role_baru SET l.role_baru=r.role_name;
ALTER TABLE roles CHANGE role_name nama_role VARCHAR(30) NOT NULL;
-- Expanded user-name capacity is retained to avoid truncating new records.
