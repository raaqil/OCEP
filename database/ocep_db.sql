-- ============================================================================
-- DATABASE: ocep_db (Arsitektur 13 Tabel Final & 4 Role RBAC)
-- Proyek: Portal SIAKAD OCEP (Online Cultural Exchange Program)
-- Universitas Budi Luhur x Japan Youth Exchange
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `ocep_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `ocep_db`;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `absensi`;
DROP TABLE IF EXISTS `pertemuan`;
DROP TABLE IF EXISTS `materi`;
DROP TABLE IF EXISTS `peserta_kelas`;
DROP TABLE IF EXISTS `kelompok_diskusi`;
DROP TABLE IF EXISTS `kelas`;
DROP TABLE IF EXISTS `pendaftaran_mhs`;
DROP TABLE IF EXISTS `dokumen_template`;
DROP TABLE IF EXISTS `pengumuman`;
DROP TABLE IF EXISTS `periode_ocep`;
DROP TABLE IF EXISTS `log_perubahan_role`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `roles`;
DROP TABLE IF EXISTS `login_attempts`;
-- Drop tabel warisan versi sebelumnya
DROP TABLE IF EXISTS `attendance`;
DROP TABLE IF EXISTS `announcements`;
DROP TABLE IF EXISTS `templates`;
DROP TABLE IF EXISTS `materials`;
DROP TABLE IF EXISTS `groups_table`;
DROP TABLE IF EXISTS `classes`;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. Tabel `roles` (4 Role Final: koordinator, mentor, mahasiswa, kaprodi)
-- ----------------------------------------------------------------------------
CREATE TABLE `roles` (
  `id_role` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `nama_role` ENUM('koordinator', 'mentor', 'mahasiswa', 'kaprodi') NOT NULL UNIQUE,
  `deskripsi_role` VARCHAR(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Tabel `users`
-- ----------------------------------------------------------------------------
CREATE TABLE `users` (
  `id_user` VARCHAR(50) PRIMARY KEY,
  `id_role` INT UNSIGNED NOT NULL,
  `kode_identitas` VARCHAR(40) DEFAULT NULL,
  `nama_lengkap` VARCHAR(140) NOT NULL,
  `email` VARCHAR(140) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `no_telp` VARCHAR(35) DEFAULT '',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_users_role` FOREIGN KEY (`id_role`) REFERENCES `roles`(`id_role`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Tabel `log_perubahan_role`
-- ----------------------------------------------------------------------------
CREATE TABLE `log_perubahan_role` (
  `id_log` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `id_user_target` VARCHAR(50) NOT NULL,
  `role_lama` VARCHAR(30) NOT NULL,
  `role_baru` VARCHAR(30) NOT NULL,
  `diubah_oleh` VARCHAR(50) NOT NULL,
  `tgl_perubahan` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_log_user_target` FOREIGN KEY (`id_user_target`) REFERENCES `users`(`id_user`) ON DELETE CASCADE,
  CONSTRAINT `fk_log_diubah_oleh` FOREIGN KEY (`diubah_oleh`) REFERENCES `users`(`id_user`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Tabel `periode_ocep`
-- ----------------------------------------------------------------------------
CREATE TABLE `periode_ocep` (
  `id_periode` VARCHAR(50) PRIMARY KEY,
  `nama_periode` VARCHAR(140) NOT NULL,
  `tanggal_buka_pendaftaran` DATE NOT NULL,
  `tanggal_tutup_pendaftaran` DATE NOT NULL,
  `tanggal_mulai` DATE NOT NULL,
  `tanggal_selesai` DATE NOT NULL,
  `status_periode` ENUM('draft', 'pendaftaran', 'berjalan', 'selesai', 'ditutup') NOT NULL DEFAULT 'pendaftaran',
  `dibuat_oleh` VARCHAR(50) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_periode_pembuat` FOREIGN KEY (`dibuat_oleh`) REFERENCES `users`(`id_user`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Tabel `dokumen_template`
-- ----------------------------------------------------------------------------
CREATE TABLE `dokumen_template` (
  `id_template` VARCHAR(50) PRIMARY KEY,
  `diunggah_oleh` VARCHAR(50) NOT NULL,
  `judul_dokumen` VARCHAR(200) NOT NULL,
  `jenis_dokumen` VARCHAR(80) NOT NULL DEFAULT 'Template Komitmen',
  `deskripsi` TEXT DEFAULT NULL,
  `file_path` VARCHAR(255) NOT NULL,
  `versi` VARCHAR(30) NOT NULL DEFAULT 'v1.0',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_template_uploader` FOREIGN KEY (`diunggah_oleh`) REFERENCES `users`(`id_user`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Tabel `pendaftaran_mhs`
-- Unique composite (id_user, id_periode) agar histori multi-periode terjaga
-- ----------------------------------------------------------------------------
CREATE TABLE `pendaftaran_mhs` (
  `id_pendaftaran` VARCHAR(50) PRIMARY KEY,
  `id_user` VARCHAR(50) NOT NULL,
  `id_periode` VARCHAR(50) NOT NULL,
  `no_registrasi` VARCHAR(60) NOT NULL,
  `nim` VARCHAR(40) NOT NULL,
  `nama_dosen_pa` VARCHAR(140) NOT NULL DEFAULT '-',
  `file_ktm` VARCHAR(255) DEFAULT '',
  `file_jadwal` VARCHAR(255) DEFAULT '',
  `id_template_komitmen` VARCHAR(50) DEFAULT NULL,
  `file_komitmen` VARCHAR(255) DEFAULT '',
  `pernyataan_komitmen` TEXT DEFAULT NULL,
  `status_pengajuan` ENUM('draft', 'diajukan') NOT NULL DEFAULT 'diajukan',
  `sumber_pendaftaran` ENUM('mandiri', 'diinput_kaprodi') NOT NULL DEFAULT 'mandiri',
  `diinput_oleh` VARCHAR(50) DEFAULT NULL,
  `status_verif_admin` ENUM('menunggu', 'revisi', 'valid', 'ditolak') NOT NULL DEFAULT 'menunggu',
  `id_admin_verifikator` VARCHAR(50) DEFAULT NULL,
  `catatan_verif_admin` TEXT DEFAULT NULL,
  `tgl_verif_admin` DATETIME DEFAULT NULL,
  `status_seleksi_prodi` ENUM('menunggu', 'lolos', 'tidak_lolos') NOT NULL DEFAULT 'menunggu',
  `id_kaprodi_seleksi` VARCHAR(50) DEFAULT NULL,
  `catatan_seleksi_prodi` TEXT DEFAULT NULL,
  `tgl_seleksi_prodi` DATETIME DEFAULT NULL,
  `tgl_daftar` DATE NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_pendaftaran_user_periode` (`id_user`, `id_periode`),
  KEY `idx_pendaftaran_nim` (`nim`),
  CONSTRAINT `fk_pendaftaran_user` FOREIGN KEY (`id_user`) REFERENCES `users`(`id_user`) ON DELETE CASCADE,
  CONSTRAINT `fk_pendaftaran_periode` FOREIGN KEY (`id_periode`) REFERENCES `periode_ocep`(`id_periode`) ON DELETE CASCADE,
  CONSTRAINT `fk_pendaftaran_template` FOREIGN KEY (`id_template_komitmen`) REFERENCES `dokumen_template`(`id_template`) ON DELETE SET NULL,
  CONSTRAINT `fk_pendaftaran_diinput` FOREIGN KEY (`diinput_oleh`) REFERENCES `users`(`id_user`) ON DELETE SET NULL,
  CONSTRAINT `fk_pendaftaran_verifikator` FOREIGN KEY (`id_admin_verifikator`) REFERENCES `users`(`id_user`) ON DELETE SET NULL,
  CONSTRAINT `fk_pendaftaran_kaprodi` FOREIGN KEY (`id_kaprodi_seleksi`) REFERENCES `users`(`id_user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. Tabel `kelas`
-- ----------------------------------------------------------------------------
CREATE TABLE `kelas` (
  `id_kelas` VARCHAR(50) PRIMARY KEY,
  `id_periode` VARCHAR(50) NOT NULL,
  `id_mentor` VARCHAR(50) DEFAULT NULL,
  `ditetapkan_oleh` VARCHAR(50) NOT NULL,
  `nama_kelas` VARCHAR(160) NOT NULL,
  `jadwal_hari` VARCHAR(80) NOT NULL DEFAULT 'Sabtu',
  `jadwal_jam` VARCHAR(100) NOT NULL DEFAULT '09:00 - 11:00 WIB',
  `kuota_maksimal` INT UNSIGNED NOT NULL DEFAULT 25,
  `link_zoom_kelas` VARCHAR(255) DEFAULT '',
  `level_kelas` VARCHAR(100) DEFAULT 'Intermediate Conversational',
  `nama_mentor_display` VARCHAR(160) DEFAULT '',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_kelas_periode` FOREIGN KEY (`id_periode`) REFERENCES `periode_ocep`(`id_periode`) ON DELETE CASCADE,
  CONSTRAINT `fk_kelas_mentor` FOREIGN KEY (`id_mentor`) REFERENCES `users`(`id_user`) ON DELETE SET NULL,
  CONSTRAINT `fk_kelas_penetap` FOREIGN KEY (`ditetapkan_oleh`) REFERENCES `users`(`id_user`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. Tabel `kelompok_diskusi`
-- ----------------------------------------------------------------------------
CREATE TABLE `kelompok_diskusi` (
  `id_kelompok` VARCHAR(50) PRIMARY KEY,
  `id_kelas` VARCHAR(50) NOT NULL,
  `nama_kelompok` VARCHAR(160) NOT NULL,
  `kuota_kelompok` INT UNSIGNED NOT NULL DEFAULT 10,
  `id_mentor` VARCHAR(50) DEFAULT NULL,
  `link_wa_kelompok` VARCHAR(255) DEFAULT '',
  `topik_bahasan` VARCHAR(200) DEFAULT '',
  `fasilitator` VARCHAR(160) DEFAULT '',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_kelompok_kelas` FOREIGN KEY (`id_kelas`) REFERENCES `kelas`(`id_kelas`) ON DELETE CASCADE,
  CONSTRAINT `fk_kelompok_mentor` FOREIGN KEY (`id_mentor`) REFERENCES `users`(`id_user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. Tabel `peserta_kelas`
-- ----------------------------------------------------------------------------
CREATE TABLE `peserta_kelas` (
  `id_peserta` VARCHAR(50) PRIMARY KEY,
  `id_pendaftaran` VARCHAR(50) NOT NULL UNIQUE,
  `id_kelas` VARCHAR(50) NOT NULL,
  `id_kelompok` VARCHAR(50) DEFAULT NULL,
  `diplot_oleh` VARCHAR(50) NOT NULL,
  `kelompok_ditetapkan_oleh` VARCHAR(50) DEFAULT NULL,
  `tgl_penempatan_kelompok` DATETIME DEFAULT NULL,
  `tgl_masuk_kelas` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `status_kelulusan` ENUM('aktif', 'lulus', 'tidak_lulus') NOT NULL DEFAULT 'aktif',
  `disetujui_oleh` VARCHAR(50) DEFAULT NULL,
  `disetujui_pada` DATETIME DEFAULT NULL,
  `catatan_kelulusan` TEXT DEFAULT NULL,
  CONSTRAINT `fk_peserta_pendaftaran` FOREIGN KEY (`id_pendaftaran`) REFERENCES `pendaftaran_mhs`(`id_pendaftaran`) ON DELETE CASCADE,
  CONSTRAINT `fk_peserta_kelas` FOREIGN KEY (`id_kelas`) REFERENCES `kelas`(`id_kelas`) ON DELETE CASCADE,
  CONSTRAINT `fk_peserta_kelompok` FOREIGN KEY (`id_kelompok`) REFERENCES `kelompok_diskusi`(`id_kelompok`) ON DELETE SET NULL,
  CONSTRAINT `fk_peserta_diplot` FOREIGN KEY (`diplot_oleh`) REFERENCES `users`(`id_user`),
  CONSTRAINT `fk_peserta_penentu_kelompok` FOREIGN KEY (`kelompok_ditetapkan_oleh`) REFERENCES `users`(`id_user`) ON DELETE SET NULL,
  CONSTRAINT `fk_peserta_penyetuju` FOREIGN KEY (`disetujui_oleh`) REFERENCES `users`(`id_user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. Tabel `pengumuman`
-- ----------------------------------------------------------------------------
CREATE TABLE `pengumuman` (
  `id_pengumuman` VARCHAR(50) PRIMARY KEY,
  `id_penulis` VARCHAR(50) NOT NULL,
  `id_periode` VARCHAR(50) DEFAULT NULL,
  `id_kelas` VARCHAR(50) DEFAULT NULL,
  `judul` VARCHAR(200) NOT NULL,
  `isi_konten` TEXT NOT NULL,
  `link_zoom_umum` VARCHAR(255) NOT NULL,
  `jadwal_tampil` VARCHAR(120) DEFAULT '',
  `meeting_id` VARCHAR(60) DEFAULT '',
  `passcode` VARCHAR(60) DEFAULT '',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_pengumuman_penulis` FOREIGN KEY (`id_penulis`) REFERENCES `users`(`id_user`),
  CONSTRAINT `fk_pengumuman_periode` FOREIGN KEY (`id_periode`) REFERENCES `periode_ocep`(`id_periode`) ON DELETE SET NULL,
  CONSTRAINT `fk_pengumuman_kelas` FOREIGN KEY (`id_kelas`) REFERENCES `kelas`(`id_kelas`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. Tabel `materi`
-- ----------------------------------------------------------------------------
CREATE TABLE `materi` (
  `id_materi` VARCHAR(50) PRIMARY KEY,
  `id_kelas` VARCHAR(50) NOT NULL,
  `diunggah_oleh` VARCHAR(50) NOT NULL,
  `judul_materi` VARCHAR(200) NOT NULL,
  `kategori_topik` VARCHAR(100) DEFAULT 'English Conversation',
  `deskripsi` TEXT DEFAULT NULL,
  `file_path` VARCHAR(255) NOT NULL,
  `tipe_file` VARCHAR(25) DEFAULT 'PDF',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_materi_kelas` FOREIGN KEY (`id_kelas`) REFERENCES `kelas`(`id_kelas`) ON DELETE CASCADE,
  CONSTRAINT `fk_materi_uploader` FOREIGN KEY (`diunggah_oleh`) REFERENCES `users`(`id_user`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. Tabel `pertemuan`
-- ----------------------------------------------------------------------------
CREATE TABLE `pertemuan` (
  `id_pertemuan` VARCHAR(50) PRIMARY KEY,
  `id_kelas` VARCHAR(50) NOT NULL,
  `pertemuan_ke` INT UNSIGNED NOT NULL,
  `judul_materi` VARCHAR(200) NOT NULL,
  `file_materi` VARCHAR(255) DEFAULT '',
  `link_zoom_sesi` VARCHAR(255) DEFAULT '',
  `tanggal_pertemuan` DATE NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_kelas_pertemuan` (`id_kelas`, `pertemuan_ke`),
  CONSTRAINT `fk_pertemuan_kelas` FOREIGN KEY (`id_kelas`) REFERENCES `kelas`(`id_kelas`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 13. Tabel `absensi`
-- Unique composite (id_pertemuan, id_peserta)
-- ----------------------------------------------------------------------------
CREATE TABLE `absensi` (
  `id_absensi` VARCHAR(60) PRIMARY KEY,
  `id_pertemuan` VARCHAR(50) NOT NULL,
  `id_peserta` VARCHAR(50) NOT NULL,
  `status_kehadiran` ENUM('hadir', 'izin', 'sakit', 'alpa') NOT NULL DEFAULT 'hadir',
  `waktu_absen` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `diinput_oleh` VARCHAR(50) NOT NULL,
  `catatan_evaluasi` TEXT DEFAULT NULL,
  UNIQUE KEY `uq_absensi_pertemuan_peserta` (`id_pertemuan`, `id_peserta`),
  CONSTRAINT `fk_absensi_pertemuan` FOREIGN KEY (`id_pertemuan`) REFERENCES `pertemuan`(`id_pertemuan`) ON DELETE CASCADE,
  CONSTRAINT `fk_absensi_peserta` FOREIGN KEY (`id_peserta`) REFERENCES `peserta_kelas`(`id_peserta`) ON DELETE CASCADE,
  CONSTRAINT `fk_absensi_penginput` FOREIGN KEY (`diinput_oleh`) REFERENCES `users`(`id_user`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabel Keamanan Tambahan: `login_attempts` (Rate Limiting Brute-Force)
-- ----------------------------------------------------------------------------
CREATE TABLE `login_attempts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `ip_address` VARCHAR(45) NOT NULL,
  `identifier` VARCHAR(140) NOT NULL,
  `attempted_at` INT UNSIGNED NOT NULL,
  INDEX `idx_ip_time` (`ip_address`, `attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SEED DATA AWAL (13 TABEL & 4 ROLE FINAL)
-- ============================================================================

INSERT INTO `roles` (`id_role`, `nama_role`, `deskripsi_role`) VALUES
(1, 'koordinator', 'Koordinator & Pengelola Utama OCEP (Periode, Verifikasi Berkas, Kelas, Plotting, Materi, Pengumuman, User, Kelulusan)'),
(2, 'mentor', 'Mentor & Pengajar Kelas (Kelompok Diskusi, Pertemuan, Presensi & Import/Export Excel .xlsx)'),
(3, 'mahasiswa', 'Mahasiswa Peserta OCEP (Registrasi, Berkas Komitmen, Materi & Pengumuman Zoom)'),
(4, 'kaprodi', 'Ketua Program Studi (Seleksi Akademik Lolos/Tidak Lolos & Rekomendasi Mahasiswa Prodi)');

-- Password default: password123 (bcrypt hash)
INSERT INTO `users` (`id_user`, `id_role`, `kode_identitas`, `nama_lengkap`, `email`, `password`, `no_telp`, `is_active`) VALUES
('u-koord-1', 1, 'KRD-001', 'Dr. Ratna Dewi, M.Hum. (Koordinator)', 'koordinator@budiluhur.ac.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '081899001122', 1),
('u-mentor-1', 2, 'MTR-001', 'Sensei Kenji Takahashi & Ms. Larasati', 'mentor@budiluhur.ac.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '081234567890', 1),
('u-mentor-2', 2, 'MTR-002', 'Ms. Ayaka Sato & Mr. Rizky', 'mentor2@budiluhur.ac.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '081298765432', 1),
('u-kaprodi-1', 4, 'KPD-001', 'Dr. Arief Wibowo, M.Kom. (Kaprodi)', 'kaprodi@budiluhur.ac.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '081677889900', 1),
('u-mhs-1', 3, '2211500142', 'Raka Pratama Putra', '2211500142@student.budiluhur.ac.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '081288994411', 1),
('u-mhs-2', 3, '2211500218', 'Nadia Ayu Lestari', '2211500218@student.budiluhur.ac.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '081377662290', 1),
('u-mhs-3', 3, '2311500089', 'Dimas Aditya Saputra', '2311500089@student.budiluhur.ac.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '085711223344', 1),
('u-mhs-4', 3, '2311500304', 'Siti Sarah Azzahra', '2311500304@student.budiluhur.ac.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '082199887766', 1),
('u-mhs-5', 3, '2311500412', 'Bagas Prakoso', '2311500412@student.budiluhur.ac.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '081299881122', 1),
('u-mhs-6', 3, '2311500519', 'Putri Maharani', '2311500519@student.budiluhur.ac.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '081355443322', 1),
('u-mhs-7', 3, '2311500621', 'Kevin Sanjaya', '2311500621@student.budiluhur.ac.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '085677889911', 1);

INSERT INTO `log_perubahan_role` (`id_user_target`, `role_lama`, `role_baru`, `diubah_oleh`, `tgl_perubahan`) VALUES
('u-mentor-1', 'mahasiswa', 'mentor', 'u-koord-1', '2026-10-01 09:00:00');

INSERT INTO `periode_ocep` (`id_periode`, `nama_periode`, `tanggal_buka_pendaftaran`, `tanggal_tutup_pendaftaran`, `tanggal_mulai`, `tanggal_selesai`, `status_periode`, `dibuat_oleh`) VALUES
('prd-2025-b0', 'Batch 0 - Semester Genap 2025/2026 (Arsip Alumni)', '2026-02-01', '2026-02-28', '2026-03-07', '2026-05-15', 'selesai', 'u-koord-1'),
('prd-2026-b1', 'Batch 1 - Semester Ganjil 2026/2027 (UBL x Japan)', '2026-10-01', '2026-10-31', '2026-11-01', '2026-12-20', 'berjalan', 'u-koord-1'),
('prd-2027-b2', 'Batch 2 - Semester Genap 2026/2027 (Pendaftaran Dibuka)', '2027-02-01', '2027-02-28', '2027-03-07', '2027-05-02', 'pendaftaran', 'u-koord-1');

INSERT INTO `dokumen_template` (`id_template`, `diunggah_oleh`, `judul_dokumen`, `jenis_dokumen`, `deskripsi`, `file_path`, `versi`, `is_active`) VALUES
('tpl-1', 'u-koord-1', 'Template Surat Keterangan Komitmen Peserta OCEP', 'Template Komitmen', 'Wajib diunduh, diisi, ditandatangani oleh mahasiswa, dan diunggah kembali saat pendaftaran OCEP.', 'Template_Surat_Komitmen_OCEP_UBL.docx', 'v1.0', 1),
('tpl-2', 'u-koord-1', 'Buku Panduan & Tata Tertib Peserta OCEP 2026', 'Dokumen Panduan', 'Informasi jadwal kegiatan, aturan kehadiran Zoom, dan kriteria kelulusan program OCEP.', 'Panduan_Peserta_OCEP_2026.pdf', 'v1.0', 1);

INSERT INTO `pendaftaran_mhs` (
  `id_pendaftaran`, `id_user`, `id_periode`, `no_registrasi`, `nim`, `nama_dosen_pa`,
  `file_ktm`, `file_jadwal`, `id_template_komitmen`, `file_komitmen`, `pernyataan_komitmen`,
  `status_pengajuan`, `sumber_pendaftaran`, `diinput_oleh`,
  `status_verif_admin`, `id_admin_verifikator`, `catatan_verif_admin`, `tgl_verif_admin`,
  `status_seleksi_prodi`, `id_kaprodi_seleksi`, `catatan_seleksi_prodi`, `tgl_seleksi_prodi`, `tgl_daftar`
) VALUES
(
  'reg-mhs-1', 'u-mhs-1', 'prd-2026-b1', 'OCEP/2026/B1/0142', '2211500142', 'Dr. Ir. Hendra Wijaya, M.Kom.',
  'KTM_2211500142_Raka.pdf', 'Jadwal_Kuliah_Ganjil_Raka.pdf', 'tpl-1', 'Surat_Komitmen_OCEP_Raka_Signed.pdf',
  'Saya berkomitmen mengikuti seluruh rangkaian kegiatan pertukaran budaya dan bahasa Inggris OCEP hingga selesai dengan penuh tanggung jawab.',
  'diajukan', 'mandiri', 'u-mhs-1',
  'valid', 'u-koord-1', 'Berkas KTM, KRS, dan Surat Komitmen lengkap dan sesuai.', '2026-10-11 10:15:00',
  'lolos', 'u-kaprodi-1', 'Direkomendasikan lolos seleksi akademik prodi.', '2026-10-11 14:20:00', '2026-10-10'
),
(
  'reg-mhs-2', 'u-mhs-2', 'prd-2026-b1', 'OCEP/2026/B1/0218', '2211500218', 'Rina Puspitasari, S.Kom., M.T.I.',
  'KTM_2211500218_Nadia.jpg', 'KRS_Jadwal_Nadia.pdf', 'tpl-1', 'Komitmen_Nadia_Ayu.pdf',
  'Saya bersedia hadir tepat waktu dan berpartisipasi aktif dalam sesi diskusi OCEP Indonesia-Jepang.',
  'diajukan', 'mandiri', 'u-mhs-2',
  'valid', 'u-koord-1', 'Seluruh dokumen administrasi valid.', '2026-10-10 09:30:00',
  'lolos', 'u-kaprodi-1', 'IPK dan jadwal mendukung penuh kegiatan OCEP.', '2026-10-10 15:00:00', '2026-10-09'
),
(
  'reg-mhs-3', 'u-mhs-3', 'prd-2026-b1', 'OCEP/2026/B1/0089', '2311500089', 'Budi Santoso, S.T., M.Kom.',
  'KTM_Dimas_2311500089.pdf', 'Jadwal_Kuliah_Dimas.pdf', 'tpl-1', 'Surat_Komitmen_Dimas.pdf',
  'Saya berkomitmen mengikuti seluruh sesi OCEP dan menjaga nama baik Universitas Budi Luhur.',
  'diajukan', 'mandiri', 'u-mhs-3',
  'menunggu', NULL, NULL, NULL,
  'menunggu', NULL, NULL, NULL, '2026-10-25'
),
(
  'reg-mhs-4', 'u-mhs-4', 'prd-2026-b1', 'OCEP/2026/B1/0304', '2311500304', 'Dr. Ir. Hendra Wijaya, M.Kom.',
  'KTM_SitiSarah.pdf', 'Jadwal_SitiSarah.pdf', 'tpl-1', 'Surat_Komitmen_SitiSarah.pdf',
  'Saya berkomitmen penuh dalam kegiatan pertukaran budaya dan kolaborasi bahasa Inggris OCEP.',
  'diajukan', 'diinput_kaprodi', 'u-kaprodi-1',
  'valid', 'u-koord-1', 'Berkas tervalidasi oleh Koordinator.', '2026-10-12 11:00:00',
  'lolos', 'u-kaprodi-1', 'Mahasiswa rekomendasi unggulan Program Studi.', '2026-10-12 13:00:00', '2026-10-12'
),
(
  'reg-mhs-5', 'u-mhs-5', 'prd-2026-b1', 'OCEP/2026/B1/0412', '2311500412', 'Dr. Ir. Hendra Wijaya, M.Kom.',
  'KTM_Bagas_2311500412.pdf', 'Jadwal_Kuliah_Bagas.pdf', 'tpl-1', 'Surat_Komitmen_Bagas_Signed.pdf',
  'Saya berkomitmen mengikuti seluruh sesi OCEP dengan disiplin tinggi.',
  'diajukan', 'mandiri', 'u-mhs-5',
  'valid', 'u-koord-1', 'Dokumen KTM, KRS, dan Surat Komitmen sudah lengkap dan valid.', '2026-10-20 10:00:00',
  'menunggu', NULL, NULL, NULL, '2026-10-19'
),
(
  'reg-mhs-6', 'u-mhs-6', 'prd-2026-b1', 'OCEP/2026/B1/0519', '2311500519', 'Rina Puspitasari, S.Kom., M.T.I.',
  'KTM_Putri_2311500519.pdf', 'Jadwal_Kuliah_Putri.pdf', 'tpl-1', 'Surat_Komitmen_Putri_Signed.pdf',
  'Saya siap berpartisipasi aktif dan menyelesaikan program pertukaran budaya OCEP.',
  'diajukan', 'mandiri', 'u-mhs-6',
  'valid', 'u-koord-1', 'Seluruh berkas persyaratan valid.', '2026-10-21 09:00:00',
  'lolos', 'u-kaprodi-1', 'Lolos seleksi akademik prodi, siap ditempatkan ke kelas.', '2026-10-21 14:00:00', '2026-10-20'
),
(
  'reg-mhs-7', 'u-mhs-7', 'prd-2026-b1', 'OCEP/2026/B1/0621', '2311500621', 'Budi Santoso, S.T., M.Kom.',
  'KTM_Kevin_Blur.jpg', 'Jadwal_Kuliah_Kevin.pdf', 'tpl-1', 'Draft_Komitmen_Kevin_TanpaTTD.pdf',
  'Saya bersedia mengikuti program OCEP.',
  'diajukan', 'mandiri', 'u-mhs-7',
  'revisi', 'u-koord-1', 'Mohon unggah ulang Surat Komitmen yang sudah dibubuhi tanda tangan basah/digital serta foto KTM yang lebih jelas.', '2026-10-24 11:30:00',
  'menunggu', NULL, NULL, NULL, '2026-10-23'
),
(
  'reg-b0-mhs-1', 'u-mhs-1', 'prd-2025-b0', 'OCEP/2025/B0/0142', '2211500142', 'Dr. Ir. Hendra Wijaya, M.Kom.',
  'KTM_2211500142_Raka_B0.pdf', 'Jadwal_Genap_Raka_B0.pdf', 'tpl-1', 'Komitmen_Raka_B0.pdf',
  'Saya berkomitmen mengikuti seluruh sesi Batch 0 OCEP hingga selesai.',
  'diajukan', 'mandiri', 'u-mhs-1',
  'valid', 'u-koord-1', 'Berkas Batch 0 lengkap dan valid.', '2026-02-20 10:00:00',
  'lolos', 'u-kaprodi-1', 'Lolos seleksi akademik Batch 0.', '2026-02-22 14:00:00', '2026-02-18'
);

INSERT INTO `kelas` (
  `id_kelas`, `id_periode`, `id_mentor`, `ditetapkan_oleh`, `nama_kelas`,
  `jadwal_hari`, `jadwal_jam`, `kuota_maksimal`, `link_zoom_kelas`, `level_kelas`, `nama_mentor_display`
) VALUES
(
  'cls-0', 'prd-2025-b0', 'u-mentor-1', 'u-koord-1', 'Batch 0 - Fuji Alumni Class (Selesai)',
  'Sabtu', '09:00 - 11:00 WIB', 25, 'https://zoom.us/j/90011223344',
  'Foundational Exchange', 'Sensei Kenji Takahashi & Ms. Larasati'
),
(
  'cls-1', 'prd-2026-b1', 'u-mentor-1', 'u-koord-1', 'Batch 1 - Sakura Class (Speaking & Culture)',
  'Sabtu', '09:00 - 11:00 WIB (11:00 - 13:00 JST)', 25, 'https://zoom.us/j/98234112098?pwd=ocep2026budiluhur',
  'Intermediate Conversational', 'Sensei Kenji Takahashi & Ms. Larasati'
),
(
  'cls-2', 'prd-2026-b1', 'u-mentor-2', 'u-koord-1', 'Batch 1 - Garuda Class (Global Discussion)',
  'Sabtu', '13:00 - 15:00 WIB (15:00 - 17:00 JST)', 20, 'https://zoom.us/j/87119023451?pwd=mentoringsession',
  'Everyday English & Exchange', 'Ms. Ayaka Sato & Mr. Rizky'
);

INSERT INTO `kelompok_diskusi` (
  `id_kelompok`, `id_kelas`, `nama_kelompok`, `kuota_kelompok`, `id_mentor`, `link_wa_kelompok`, `topik_bahasan`, `fasilitator`
) VALUES
('grp-1', 'cls-1', 'Kelompok 1 - Tokyo-Jakarta Bridge', 10, 'u-mentor-1', 'https://chat.whatsapp.com/ocep-grp1', 'Daily Campus Life & Youth Culture', 'Haruto (Japan) & Raka (UBL)'),
('grp-2', 'cls-1', 'Kelompok 2 - Fuji-Merapi Circle', 10, 'u-mentor-1', 'https://chat.whatsapp.com/ocep-grp2', 'Culinary Heritage & Local Traditions', 'Yui (Japan) & Nadia (UBL)'),
('grp-3', 'cls-2', 'Kelompok 3 - Nusantara-Nippon Connect', 10, 'u-mentor-2', 'https://chat.whatsapp.com/ocep-grp3', 'Technology, Innovation & Future Dreams', 'Sora (Japan) & Siti (UBL)');

INSERT INTO `peserta_kelas` (
  `id_peserta`, `id_pendaftaran`, `id_kelas`, `id_kelompok`, `diplot_oleh`,
  `kelompok_ditetapkan_oleh`, `tgl_penempatan_kelompok`, `tgl_masuk_kelas`,
  `status_kelulusan`, `disetujui_oleh`, `disetujui_pada`, `catatan_kelulusan`
) VALUES
(
  'pst-0-1', 'reg-b0-mhs-1', 'cls-0', NULL, 'u-koord-1',
  NULL, NULL, '2026-03-01 09:00:00',
  'lulus', 'u-koord-1', '2026-05-20 16:00:00', 'Alumni Batch 0 dengan predikat sangat aktif dan kehadiran 100%.'
),
(
  'pst-1', 'reg-mhs-1', 'cls-1', 'grp-1', 'u-koord-1',
  'u-mentor-1', '2026-10-12 08:00:00', '2026-10-11 16:00:00',
  'aktif', NULL, NULL, NULL
),
(
  'pst-2', 'reg-mhs-2', 'cls-1', 'grp-2', 'u-koord-1',
  'u-mentor-1', '2026-10-12 08:05:00', '2026-10-10 16:00:00',
  'lulus', 'u-koord-1', '2026-11-01 17:00:00', 'Memenuhi 100% kehadiran dan aktif dalam proyek pertukaran budaya.'
),
(
  'pst-4', 'reg-mhs-4', 'cls-2', 'grp-3', 'u-koord-1',
  'u-mentor-2', '2026-10-13 09:00:00', '2026-10-12 15:00:00',
  'lulus', 'u-koord-1', '2026-11-01 17:05:00', 'Menyelesaikan presentasi akhir kolaborasi bilateral dengan sangat baik.'
);

INSERT INTO `pengumuman` (
  `id_pengumuman`, `id_penulis`, `id_periode`, `id_kelas`, `judul`, `isi_konten`, `link_zoom_umum`, `jadwal_tampil`, `meeting_id`, `passcode`
) VALUES
(
  'ann-1', 'u-koord-1', 'prd-2026-b1', NULL,
  'Sesi Live Pertemuan 4: Cultural Showcase Indonesia x Japan',
  'Harap bergabung 10 menit sebelum sesi dimulai dan gunakan format nama: [Kelas_Nama_UBL].',
  'https://zoom.us/j/98234112098?pwd=ocep2026budiluhur',
  'Sabtu, 1 November 2026 · 09:00 WIB', '982 3411 2098', 'OCEP2026'
),
(
  'ann-2', 'u-koord-1', 'prd-2026-b1', 'cls-1',
  'Breakout Group Mentoring & Speaking Practice',
  'Sesi latihan percakapan kelompok kecil bersama mentor dan rekan dari Jepang.',
  'https://zoom.us/j/87119023451?pwd=mentoringsession',
  'Rabu, 4 November 2026 · 15:30 WIB', '871 1902 3451', 'SPEAKUP'
);

INSERT INTO `materi` (
  `id_materi`, `id_kelas`, `diunggah_oleh`, `judul_materi`, `kategori_topik`, `deskripsi`, `file_path`, `tipe_file`
) VALUES
(
  'mat-1', 'cls-1', 'u-koord-1', 'Module 01: Ice Breaking & Cross-Cultural Greetings',
  'English Conversation',
  'Panduan percakapan pembuka bahasa Inggris, perkenalan diri, serta etika komunikasi saat berdiskusi dengan rekan mahasiswa dari Jepang.',
  'OCEP_Module_01_Greetings.pdf', 'PDF'
),
(
  'mat-2', 'cls-1', 'u-koord-1', 'Module 02: Sharing Local Traditions & Campus Life',
  'Cultural Exchange',
  'Kosakata dan kerangka bercerita (storytelling) untuk memperkenalkan budaya Indonesia dan menggali kehidupan kampus di Jepang.',
  'OCEP_Module_02_Cultural_Exchange.pptx', 'PPTX'
),
(
  'mat-3', 'cls-2', 'u-koord-1', 'Module 03: Expressing Opinions in Group Discussions',
  'Group Discussions',
  'Frasa penting untuk menyampaikan pendapat secara sopan, bertanya balik, dan menyimpulkan diskusi kelompok.',
  'OCEP_Module_03_Group_Discussion_Phrases.pdf', 'PDF'
);

INSERT INTO `pertemuan` (
  `id_pertemuan`, `id_kelas`, `pertemuan_ke`, `judul_materi`, `file_materi`, `link_zoom_sesi`, `tanggal_pertemuan`
) VALUES
('prt-cls1-1', 'cls-1', 1, 'Pertemuan 1: Ice Breaking & Introductions', 'OCEP_Module_01_Greetings.pdf', 'https://zoom.us/j/98234112098', '2026-10-12'),
('prt-cls1-2', 'cls-1', 2, 'Pertemuan 2: Campus Life & Traditions', 'OCEP_Module_02_Cultural_Exchange.pptx', 'https://zoom.us/j/98234112098', '2026-10-19'),
('prt-cls2-1', 'cls-2', 1, 'Pertemuan 1: Global Youth Perspectives', 'OCEP_Module_03_Group_Discussion_Phrases.pdf', 'https://zoom.us/j/87119023451', '2026-10-12');

INSERT INTO `absensi` (
  `id_absensi`, `id_pertemuan`, `id_peserta`, `status_kehadiran`, `waktu_absen`, `diinput_oleh`, `catatan_evaluasi`
) VALUES
('abs-1', 'prt-cls1-1', 'pst-1', 'hadir', '2026-10-12 09:10:00', 'u-mentor-1', 'Aktif bertanya dalam breakout room'),
('abs-2', 'prt-cls1-1', 'pst-2', 'hadir', '2026-10-12 09:05:00', 'u-mentor-1', 'Presentasi kelompok sangat baik'),
('abs-3', 'prt-cls2-1', 'pst-4', 'izin', '2026-10-12 13:00:00', 'u-mentor-2', 'Ada ujian susulan kampus');
