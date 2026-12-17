-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: ocep_db
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `absensi`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `absensi` (
  `id_absensi` varchar(60) NOT NULL,
  `id_pertemuan` varchar(50) NOT NULL,
  `id_peserta` varchar(50) NOT NULL,
  `status_kehadiran` enum('hadir','izin','sakit','alpa') NOT NULL DEFAULT 'alpa',
  `waktu_absen` datetime DEFAULT NULL,
  `diinput_oleh` varchar(50) DEFAULT NULL,
  `catatan_evaluasi` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_absensi`),
  UNIQUE KEY `uq_absensi_pertemuan_peserta` (`id_pertemuan`,`id_peserta`),
  KEY `fk_absensi_peserta` (`id_peserta`),
  KEY `fk_absensi_penginput` (`diinput_oleh`),
  CONSTRAINT `fk_absensi_penginput` FOREIGN KEY (`diinput_oleh`) REFERENCES `users` (`id_user`),
  CONSTRAINT `fk_absensi_pertemuan` FOREIGN KEY (`id_pertemuan`) REFERENCES `pertemuan` (`id_pertemuan`) ON DELETE CASCADE,
  CONSTRAINT `fk_absensi_peserta` FOREIGN KEY (`id_peserta`) REFERENCES `peserta_kelas` (`id_peserta`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `dokumen_template`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `dokumen_template` (
  `id_template` varchar(50) NOT NULL,
  `diunggah_oleh` varchar(50) NOT NULL,
  `judul_dokumen` varchar(200) NOT NULL,
  `jenis_dokumen` varchar(80) NOT NULL DEFAULT 'Template Komitmen',
  `deskripsi` text DEFAULT NULL,
  `file_path` varchar(255) NOT NULL,
  `versi` varchar(30) NOT NULL DEFAULT 'v1.0',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_template`),
  KEY `fk_template_uploader` (`diunggah_oleh`),
  CONSTRAINT `fk_template_uploader` FOREIGN KEY (`diunggah_oleh`) REFERENCES `users` (`id_user`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `kelas`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `kelas` (
  `id_kelas` varchar(50) NOT NULL,
  `id_periode` varchar(50) NOT NULL,
  `id_mentor` varchar(50) NOT NULL,
  `ditetapkan_oleh` varchar(50) NOT NULL,
  `nama_kelas` varchar(160) NOT NULL,
  `jadwal_hari` varchar(80) NOT NULL DEFAULT 'Sabtu',
  `jadwal_jam` varchar(100) NOT NULL DEFAULT '09:00 - 11:00 WIB',
  `kuota_maksimal` int(10) unsigned NOT NULL DEFAULT 25,
  `link_zoom_kelas` varchar(255) DEFAULT '',
  `level_kelas` varchar(100) DEFAULT 'Intermediate Conversational',
  `nama_mentor_display` varchar(160) DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_kelas`),
  UNIQUE KEY `uq_kelas_nama_periode` (`id_periode`,`nama_kelas`),
  KEY `fk_kelas_penetap` (`ditetapkan_oleh`),
  KEY `fk_kelas_mentor` (`id_mentor`),
  CONSTRAINT `fk_kelas_mentor` FOREIGN KEY (`id_mentor`) REFERENCES `users` (`id_user`),
  CONSTRAINT `fk_kelas_penetap` FOREIGN KEY (`ditetapkan_oleh`) REFERENCES `users` (`id_user`),
  CONSTRAINT `fk_kelas_periode` FOREIGN KEY (`id_periode`) REFERENCES `periode_ocep` (`id_periode`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `kelompok_diskusi`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `kelompok_diskusi` (
  `id_kelompok` varchar(50) NOT NULL,
  `id_kelas` varchar(50) NOT NULL,
  `nama_kelompok` varchar(160) NOT NULL,
  `kuota_kelompok` int(10) unsigned NOT NULL DEFAULT 10,
  `id_mentor` varchar(50) DEFAULT NULL,
  `link_wa_kelompok` varchar(255) DEFAULT '',
  `topik_bahasan` varchar(200) DEFAULT '',
  `fasilitator` varchar(160) DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_kelompok`),
  UNIQUE KEY `uq_kelompok_nama_kelas` (`id_kelas`,`nama_kelompok`),
  UNIQUE KEY `uq_kelompok_kelas_id` (`id_kelas`,`id_kelompok`),
  KEY `fk_kelompok_mentor` (`id_mentor`),
  CONSTRAINT `fk_kelompok_kelas` FOREIGN KEY (`id_kelas`) REFERENCES `kelas` (`id_kelas`) ON DELETE CASCADE,
  CONSTRAINT `fk_kelompok_mentor` FOREIGN KEY (`id_mentor`) REFERENCES `users` (`id_user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `log_perubahan_role`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `log_perubahan_role` (
  `id_log` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `id_user_target` varchar(50) NOT NULL,
  `role_lama` int(10) unsigned NOT NULL,
  `role_baru` int(10) unsigned NOT NULL,
  `diubah_oleh` varchar(50) NOT NULL,
  `tgl_perubahan` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_log`),
  KEY `fk_log_user_target` (`id_user_target`),
  KEY `fk_log_diubah_oleh` (`diubah_oleh`),
  KEY `fk_log_role_lama` (`role_lama`),
  KEY `fk_log_role_baru` (`role_baru`),
  CONSTRAINT `fk_log_diubah_oleh` FOREIGN KEY (`diubah_oleh`) REFERENCES `users` (`id_user`) ON DELETE CASCADE,
  CONSTRAINT `fk_log_role_baru` FOREIGN KEY (`role_baru`) REFERENCES `roles` (`id_role`),
  CONSTRAINT `fk_log_role_lama` FOREIGN KEY (`role_lama`) REFERENCES `roles` (`id_role`),
  CONSTRAINT `fk_log_user_target` FOREIGN KEY (`id_user_target`) REFERENCES `users` (`id_user`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `login_attempts`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `login_attempts` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ip_address` varchar(45) NOT NULL,
  `identifier` varchar(140) NOT NULL,
  `attempted_at` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ip_time` (`ip_address`,`attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `materi`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `materi` (
  `id_materi` varchar(50) NOT NULL,
  `id_kelas` varchar(50) NOT NULL,
  `diunggah_oleh` varchar(50) NOT NULL,
  `judul_materi` varchar(200) NOT NULL,
  `kategori_topik` varchar(100) DEFAULT 'English Conversation',
  `deskripsi` text DEFAULT NULL,
  `file_path` varchar(255) NOT NULL,
  `tipe_file` varchar(25) DEFAULT 'PDF',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_materi`),
  KEY `fk_materi_kelas` (`id_kelas`),
  KEY `fk_materi_uploader` (`diunggah_oleh`),
  CONSTRAINT `fk_materi_kelas` FOREIGN KEY (`id_kelas`) REFERENCES `kelas` (`id_kelas`) ON DELETE CASCADE,
  CONSTRAINT `fk_materi_uploader` FOREIGN KEY (`diunggah_oleh`) REFERENCES `users` (`id_user`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pendaftaran_mhs`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pendaftaran_mhs` (
  `id_pendaftaran` varchar(50) NOT NULL,
  `id_user` varchar(50) NOT NULL,
  `id_periode` varchar(50) NOT NULL,
  `no_registrasi` varchar(60) NOT NULL,
  `nim` varchar(40) NOT NULL,
  `nama_dosen_pa` varchar(140) NOT NULL DEFAULT '-',
  `file_ktm` varchar(255) DEFAULT '',
  `file_jadwal` varchar(255) DEFAULT '',
  `id_template_komitmen` varchar(50) DEFAULT NULL,
  `file_komitmen` varchar(255) DEFAULT '',
  `pernyataan_komitmen` text DEFAULT NULL,
  `status_pengajuan` enum('draft','diajukan') NOT NULL DEFAULT 'draft',
  `sumber_pendaftaran` enum('mandiri','diinput_kaprodi') NOT NULL DEFAULT 'mandiri',
  `diinput_oleh` varchar(50) DEFAULT NULL,
  `status_verif_admin` enum('menunggu','revisi','valid','ditolak') NOT NULL DEFAULT 'menunggu',
  `id_admin_verifikator` varchar(50) DEFAULT NULL,
  `catatan_verif_admin` text DEFAULT NULL,
  `tgl_verif_admin` datetime DEFAULT NULL,
  `status_seleksi_prodi` enum('menunggu','lolos','tidak_lolos') NOT NULL DEFAULT 'menunggu',
  `id_kaprodi_seleksi` varchar(50) DEFAULT NULL,
  `catatan_seleksi_prodi` text DEFAULT NULL,
  `tgl_seleksi_prodi` datetime DEFAULT NULL,
  `tgl_daftar` date NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `tgl_pengajuan` datetime DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `id_kaprodi_penanggung_jawab` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id_pendaftaran`),
  UNIQUE KEY `uq_pendaftaran_user_periode` (`id_user`,`id_periode`),
  KEY `idx_pendaftaran_nim` (`nim`),
  KEY `fk_pendaftaran_template` (`id_template_komitmen`),
  KEY `fk_pendaftaran_diinput` (`diinput_oleh`),
  KEY `fk_pendaftaran_verifikator` (`id_admin_verifikator`),
  KEY `fk_pendaftaran_kaprodi` (`id_kaprodi_seleksi`),
  KEY `idx_pendaftaran_status` (`id_periode`,`status_verif_admin`,`status_seleksi_prodi`),
  KEY `fk_pendaftaran_penanggung_jawab` (`id_kaprodi_penanggung_jawab`),
  CONSTRAINT `fk_pendaftaran_diinput` FOREIGN KEY (`diinput_oleh`) REFERENCES `users` (`id_user`) ON DELETE SET NULL,
  CONSTRAINT `fk_pendaftaran_kaprodi` FOREIGN KEY (`id_kaprodi_seleksi`) REFERENCES `users` (`id_user`) ON DELETE SET NULL,
  CONSTRAINT `fk_pendaftaran_penanggung_jawab` FOREIGN KEY (`id_kaprodi_penanggung_jawab`) REFERENCES `users` (`id_user`),
  CONSTRAINT `fk_pendaftaran_periode` FOREIGN KEY (`id_periode`) REFERENCES `periode_ocep` (`id_periode`) ON DELETE CASCADE,
  CONSTRAINT `fk_pendaftaran_template` FOREIGN KEY (`id_template_komitmen`) REFERENCES `dokumen_template` (`id_template`) ON DELETE SET NULL,
  CONSTRAINT `fk_pendaftaran_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE CASCADE,
  CONSTRAINT `fk_pendaftaran_verifikator` FOREIGN KEY (`id_admin_verifikator`) REFERENCES `users` (`id_user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pengumuman`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pengumuman` (
  `id_pengumuman` varchar(50) NOT NULL,
  `id_penulis` varchar(50) NOT NULL,
  `id_periode` varchar(50) DEFAULT NULL,
  `id_kelas` varchar(50) DEFAULT NULL,
  `judul` varchar(200) NOT NULL,
  `isi_konten` text NOT NULL,
  `link_zoom_umum` varchar(255) NOT NULL,
  `jadwal_tampil` varchar(120) DEFAULT '',
  `meeting_id` varchar(60) DEFAULT '',
  `passcode` varchar(60) DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_pengumuman`),
  KEY `fk_pengumuman_penulis` (`id_penulis`),
  KEY `fk_pengumuman_periode` (`id_periode`),
  KEY `fk_pengumuman_kelas` (`id_kelas`),
  CONSTRAINT `fk_pengumuman_kelas` FOREIGN KEY (`id_kelas`) REFERENCES `kelas` (`id_kelas`) ON DELETE SET NULL,
  CONSTRAINT `fk_pengumuman_penulis` FOREIGN KEY (`id_penulis`) REFERENCES `users` (`id_user`),
  CONSTRAINT `fk_pengumuman_periode` FOREIGN KEY (`id_periode`) REFERENCES `periode_ocep` (`id_periode`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `periode_ocep`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `periode_ocep` (
  `id_periode` varchar(50) NOT NULL,
  `nama_periode` varchar(140) NOT NULL,
  `tanggal_buka_pendaftaran` date NOT NULL,
  `tanggal_tutup_pendaftaran` date NOT NULL,
  `tanggal_mulai` date NOT NULL,
  `tanggal_selesai` date NOT NULL,
  `status_periode` enum('draft','pendaftaran','berjalan','selesai','ditutup') NOT NULL DEFAULT 'draft',
  `dibuat_oleh` varchar(50) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_periode`),
  UNIQUE KEY `uq_periode_nama` (`nama_periode`),
  KEY `fk_periode_pembuat` (`dibuat_oleh`),
  CONSTRAINT `fk_periode_pembuat` FOREIGN KEY (`dibuat_oleh`) REFERENCES `users` (`id_user`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pertemuan`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pertemuan` (
  `id_pertemuan` varchar(50) NOT NULL,
  `id_kelas` varchar(50) NOT NULL,
  `pertemuan_ke` int(10) unsigned NOT NULL,
  `judul_materi` varchar(200) NOT NULL,
  `file_materi` varchar(255) DEFAULT '',
  `link_zoom_sesi` varchar(255) DEFAULT '',
  `tanggal_pertemuan` date NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_pertemuan`),
  UNIQUE KEY `uq_kelas_pertemuan` (`id_kelas`,`pertemuan_ke`),
  CONSTRAINT `fk_pertemuan_kelas` FOREIGN KEY (`id_kelas`) REFERENCES `kelas` (`id_kelas`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `peserta_kelas`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `peserta_kelas` (
  `id_peserta` varchar(50) NOT NULL,
  `id_pendaftaran` varchar(50) NOT NULL,
  `id_kelas` varchar(50) NOT NULL,
  `id_kelompok` varchar(50) DEFAULT NULL,
  `diplot_oleh` varchar(50) NOT NULL,
  `kelompok_ditetapkan_oleh` varchar(50) DEFAULT NULL,
  `tgl_penempatan_kelompok` datetime DEFAULT NULL,
  `tgl_masuk_kelas` datetime NOT NULL DEFAULT current_timestamp(),
  `status_kelulusan` enum('aktif','lulus','tidak_lulus') NOT NULL DEFAULT 'aktif',
  `disetujui_oleh` varchar(50) DEFAULT NULL,
  `disetujui_pada` datetime DEFAULT NULL,
  `catatan_kelulusan` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_peserta`),
  UNIQUE KEY `id_pendaftaran` (`id_pendaftaran`),
  KEY `fk_peserta_kelompok` (`id_kelompok`),
  KEY `fk_peserta_diplot` (`diplot_oleh`),
  KEY `fk_peserta_penentu_kelompok` (`kelompok_ditetapkan_oleh`),
  KEY `fk_peserta_penyetuju` (`disetujui_oleh`),
  KEY `idx_peserta_kelas_kelompok` (`id_kelas`,`id_kelompok`),
  KEY `idx_riwayat_kelulusan` (`status_kelulusan`,`disetujui_pada`),
  CONSTRAINT `fk_peserta_diplot` FOREIGN KEY (`diplot_oleh`) REFERENCES `users` (`id_user`),
  CONSTRAINT `fk_peserta_kelas` FOREIGN KEY (`id_kelas`) REFERENCES `kelas` (`id_kelas`) ON DELETE CASCADE,
  CONSTRAINT `fk_peserta_kelompok` FOREIGN KEY (`id_kelompok`) REFERENCES `kelompok_diskusi` (`id_kelompok`) ON DELETE SET NULL,
  CONSTRAINT `fk_peserta_kelompok_kelas` FOREIGN KEY (`id_kelas`, `id_kelompok`) REFERENCES `kelompok_diskusi` (`id_kelas`, `id_kelompok`),
  CONSTRAINT `fk_peserta_pendaftaran` FOREIGN KEY (`id_pendaftaran`) REFERENCES `pendaftaran_mhs` (`id_pendaftaran`) ON DELETE CASCADE,
  CONSTRAINT `fk_peserta_penentu_kelompok` FOREIGN KEY (`kelompok_ditetapkan_oleh`) REFERENCES `users` (`id_user`) ON DELETE SET NULL,
  CONSTRAINT `fk_peserta_penyetuju` FOREIGN KEY (`disetujui_oleh`) REFERENCES `users` (`id_user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `roles`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `roles` (
  `id_role` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `role_name` varchar(30) NOT NULL,
  `deskripsi_role` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id_role`),
  UNIQUE KEY `nama_role` (`role_name`),
  CONSTRAINT `chk_roles_business` CHECK (`role_name` in ('koordinator','kaprodi','mentor','mahasiswa'))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `users`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id_user` varchar(50) NOT NULL,
  `id_role` int(10) unsigned NOT NULL,
  `kode_identitas` varchar(40) DEFAULT NULL,
  `nama_lengkap` varchar(150) NOT NULL,
  `email` varchar(140) NOT NULL,
  `password` varchar(255) NOT NULL,
  `no_telp` varchar(35) DEFAULT '',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_user`),
  UNIQUE KEY `email` (`email`),
  KEY `fk_users_role` (`id_role`),
  CONSTRAINT `fk_users_role` FOREIGN KEY (`id_role`) REFERENCES `roles` (`id_role`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-14 12:01:50
