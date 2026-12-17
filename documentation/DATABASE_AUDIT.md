# Audit database OCEP — 14 Desember 2026

Acuan: `DBocep_Revisi_Final_Verifikasi_Kelas (1).txt` di Downloads, dikonfirmasi pengguna sebagai ERD yang dimaksud, dan PDF `Analisis_Proses_Bisnis_OCEP_Final_Verifikasi_Kelas (1).pdf` (7 halaman). MariaDB aktual: 10.4.32. Seluruh 125 kolom ERD diperiksa; semua nama kolom ERD kini tersedia.

## Bukti struktur

- [Snapshot sebelum](database-before.json): SHOW CREATE TABLE, SHOW FULL COLUMNS, SHOW INDEX, INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS, jumlah baris, pemeriksaan integritas.
- [Snapshot sesudah](database-after.json): pemeriksaan yang sama setelah migrasi.
- [Perbandingan per kolom](erd-column-comparison.json): tipe ERD, anotasi PK/FK/nullable/default/increment, dan metadata aktual. Foreign key serta indeks gabungan dapat dibandingkan langsung pada snapshot.

Terdapat 13 tabel bisnis dan satu tabel teknis `login_attempts`. Tabel teknis dipakai `auth.php` untuk membatasi percobaan gagal per IP dalam jendela 5 menit; tetap dipertahankan.

| Tabel | Baris sebelum | Baris sesudah |
|---|---:|---:|
| roles | 4 | 4 |
| users | 11 | 11 |
| log_perubahan_role | 1 | 1 |
| periode_ocep | 3 | 3 |
| pengumuman | 2 | 2 |
| dokumen_template | 2 | 2 |
| pendaftaran_mhs | 8 | 8 |
| kelas | 3 | 3 |
| kelompok_diskusi | 3 | 3 |
| peserta_kelas | 4 | 4 |
| materi | 3 | 3 |
| pertemuan | 3 | 3 |
| absensi | 3 | 3 |
| login_attempts | 0 | 0 |

## Perubahan

`20261214_integrity.sql` menambahkan `tgl_pengajuan`, timestamp `updated_at` yang belum ada, dan `created_at` pada peserta/absensi. Default pengajuan dan periode menjadi `draft`; default kehadiran menjadi `alpa`, tanpa membuat baris absensi otomatis. Waktu/pencatat absensi boleh NULL sesuai ERD. Mentor kelas menjadi wajib dan foreign key tidak lagi menggunakan SET NULL.

Ditambahkan unique nama periode, nama kelas per periode, nama kelompok per kelas, pasangan kelas/kelompok, indeks antrean/status, dan indeks riwayat. Constraint unik `(id_user,id_periode)`, satu penempatan per pendaftaran, dan satu absensi per peserta/pertemuan sebelumnya sudah tersedia dan dipertahankan. FK gabungan `(id_kelas,id_kelompok)` kini mencegah penempatan kelompok lintas kelas.

`20261214_roles.sql` menyelaraskan `roles.nama_role` menjadi `role_name` VARCHAR(30) dengan CHECK empat peran, mengubah `role_lama/role_baru` dari teks menjadi ID role dengan foreign key, dan memperluas nama pengguna menjadi 150 karakter. ID empat role tidak berubah. Log lama tetap bermakna mahasiswa → mentor.

Kolom tambahan `id_kaprodi_penanggung_jawab` memakai FK ke users untuk penugasan seleksi per pendaftaran. Ini membatasi akses tanpa mengarang struktur program studi. `diinput_oleh` tetap menyimpan provenance penginput dan tidak ditimpa ketika penugasan berubah.

## Adaptasi kompatibilitas terhadap ERD

Skema belum identik secara fisik pada seluruh tipe: primary key bisnis existing memakai VARCHAR seperti `u-mhs-1`, `cls-1`, bukan INT AUTO_INCREMENT pada ERD. ID tersebut dan tipe FK pasangannya dipertahankan agar identitas, URL berkas, dan relasi lama tidak diganti. ID baru menggunakan random 96-bit; `roles`, log role, serta login_attempts tetap memakai integer AUTO_INCREMENT. Konversi ID bisnis ke integer memerlukan migrasi pemetaan identitas tersendiri, bukan cast langsung.

Sejumlah VARCHAR existing lebih lebar daripada ERD; tidak dipersempit agar data tidak terpotong. Beberapa DATETIME/TIMESTAMP dan default existing tetap kompatibel dengan API; metadata lengkap tersedia per kolom. Metadata tambahan seperti `kode_identitas`, nomor registrasi, pernyataan komitmen, kategori materi, tingkat kelas, informasi Zoom, dan deskripsi role dipertahankan karena digunakan. Tidak ada tabel bisnis atau kolom aktif yang dihapus.

Relasi periode pendaftaran/kelas, kelas peserta/pertemuan, NIM antarperiode, serta kapasitas divalidasi di backend. Transaksi dan FOR UPDATE melindungi penempatan, pengelompokan, perubahan kuota, penyimpanan pendaftaran, dan absensi. Administrasi/seleksi/kelulusan tetap status terpisah.

## Hasil integritas dan data warisan

Tidak ditemukan periode peserta yang tidak cocok, kelompok beda kelas, absensi beda kelas, NIM berbeda bagi user yang sama, NIM dipakai dua akun, pendaftaran ganda, atau kapasitas terlampaui.

Dua hasil Lulus lama dicatat sebelum akhir periode. Delapan pendaftaran lama tidak memiliki `tgl_pengajuan` karena kolom tersebut sebelumnya belum tersedia. Data ini tidak diberi tanggal atau keputusan buatan. Semua pengajuan baru menyimpan waktu aktual; kelulusan baru ditolak sebelum periode berakhir. Timestamp yang baru ditambahkan tidak dianggap sebagai bukti waktu perubahan historis.

Berkas contoh dari data existing sebagian hanya nama file tanpa biner. API mengembalikan 404 untuk file yang tidak tersedia; tidak membuat dokumen resmi simulasi. Nama yang tercatat tetap dipertahankan dan UI memberi informasi ketersediaan berkas. Email mahasiswa lama dengan subdomain `student.budiluhur.ac.id` tetap dipertahankan; pembuatan akun baru mengikuti domain `budiluhur.ac.id` yang dikonfirmasi pengguna.

## Backup, migration, rollback

Backup konsisten dibuat sebelum perubahan di `C:\Users\HP\.codex\backups\OCEP\before-audit-20261214.sql`, di luar webroot dan Git. Migrasi produksi sudah dijalankan. Kedua migrasi dapat dijalankan kembali dan telah diuji pada database terisolasi.

DDL MariaDB melakukan implicit commit. Hentikan penulisan selama migrasi dan pastikan backup sukses sebelum memulai. Jika berhenti karena data warisan melanggar constraint, periksa snapshot/data tersebut; jangan menonaktifkan integritas untuk memaksakan migrasi.

Rollback kode lama memerlukan `20261214_roles_rollback.sql` terlebih dahulu, kemudian `20261214_rollback.sql`. Rollback role mengembalikan nama kolom dan label log tanpa mengganti identitas. Rollback integritas mempertahankan kolom/timestamp baru agar data baru tidak hilang, serta membuat indeks pendukung sebelum melepas unique index. Uji ulang di database salinan sebelum rollback produksi. Restorasi dump penuh harus dilakukan ke database terpisah; jangan mengimpor dump lama di atas data produksi baru.
