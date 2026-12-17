-- Additive rollback: keep timestamps and submission dates to preserve new data.
USE ocep_db;
ALTER TABLE peserta_kelas DROP FOREIGN KEY IF EXISTS fk_peserta_kelompok_kelas;
CREATE INDEX IF NOT EXISTS idx_kelas_periode_rollback ON kelas (id_periode);
CREATE INDEX IF NOT EXISTS idx_kelompok_kelas_rollback ON kelompok_diskusi (id_kelas);
DROP INDEX IF EXISTS uq_periode_nama ON periode_ocep;
DROP INDEX IF EXISTS uq_kelas_nama_periode ON kelas;
DROP INDEX IF EXISTS uq_kelompok_nama_kelas ON kelompok_diskusi;
-- The composite index must remain while other foreign keys depend on it.
-- Full restoration requires the pre-migration dump in an isolated database.
