-- Run after a consistent backup. Compatible with MariaDB 10.4.
USE ocep_db;
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
ALTER TABLE periode_ocep ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
ALTER TABLE kelas ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
ALTER TABLE pendaftaran_mhs ADD COLUMN IF NOT EXISTS tgl_pengajuan DATETIME NULL;
-- Explicit per-registration assignment, without inventing a study-program hierarchy.
ALTER TABLE pendaftaran_mhs ADD COLUMN IF NOT EXISTS id_kaprodi_penanggung_jawab VARCHAR(50) NULL;
ALTER TABLE pendaftaran_mhs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
ALTER TABLE peserta_kelas ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE peserta_kelas ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
ALTER TABLE materi ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
ALTER TABLE pengumuman ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
ALTER TABLE absensi ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE absensi ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
ALTER TABLE pendaftaran_mhs ALTER status_pengajuan SET DEFAULT 'draft';
ALTER TABLE periode_ocep ALTER status_periode SET DEFAULT 'draft';
ALTER TABLE absensi MODIFY waktu_absen DATETIME NULL DEFAULT NULL;
ALTER TABLE absensi MODIFY diinput_oleh VARCHAR(50) NULL;
ALTER TABLE absensi ALTER status_kehadiran SET DEFAULT 'alpa';
ALTER TABLE kelas DROP FOREIGN KEY IF EXISTS fk_kelas_mentor;
ALTER TABLE kelas MODIFY id_mentor VARCHAR(50) NOT NULL;
ALTER TABLE kelas ADD CONSTRAINT fk_kelas_mentor FOREIGN KEY (id_mentor) REFERENCES users (id_user);
CREATE UNIQUE INDEX IF NOT EXISTS uq_periode_nama ON periode_ocep (nama_periode);
CREATE UNIQUE INDEX IF NOT EXISTS uq_kelas_nama_periode ON kelas (id_periode, nama_kelas);
CREATE UNIQUE INDEX IF NOT EXISTS uq_kelompok_nama_kelas ON kelompok_diskusi (id_kelas, nama_kelompok);
CREATE UNIQUE INDEX IF NOT EXISTS uq_kelompok_kelas_id ON kelompok_diskusi (id_kelas, id_kelompok);
CREATE INDEX IF NOT EXISTS idx_pendaftaran_status ON pendaftaran_mhs (id_periode, status_verif_admin, status_seleksi_prodi);
CREATE INDEX IF NOT EXISTS idx_peserta_kelas_kelompok ON peserta_kelas (id_kelas, id_kelompok);
CREATE INDEX IF NOT EXISTS idx_riwayat_kelulusan ON peserta_kelas (status_kelulusan, disetujui_pada);
-- ADD FOREIGN KEY has no IF NOT EXISTS in this MariaDB version.
SET @ddl = IF(EXISTS(SELECT 1 FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE() AND CONSTRAINT_NAME='fk_peserta_kelompok_kelas'), 'SELECT 1', 'ALTER TABLE peserta_kelas ADD CONSTRAINT fk_peserta_kelompok_kelas FOREIGN KEY (id_kelas, id_kelompok) REFERENCES kelompok_diskusi (id_kelas, id_kelompok)');
PREPARE migration_stmt FROM @ddl;
EXECUTE migration_stmt;
DEALLOCATE PREPARE migration_stmt;
SET @ddl = IF(EXISTS(SELECT 1 FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE() AND CONSTRAINT_NAME='fk_pendaftaran_penanggung_jawab'), 'SELECT 1', 'ALTER TABLE pendaftaran_mhs ADD CONSTRAINT fk_pendaftaran_penanggung_jawab FOREIGN KEY (id_kaprodi_penanggung_jawab) REFERENCES users (id_user)');
PREPARE migration_stmt FROM @ddl;
EXECUTE migration_stmt;
DEALLOCATE PREPARE migration_stmt;
