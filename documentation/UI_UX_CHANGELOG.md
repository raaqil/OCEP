# Perubahan UI/UX

Identitas biru, putih, merah, font DM Sans, logo, dan aset existing dipertahankan. Portal operasional dipisah dari monolit lama menjadi komponen React yang memakai API PHP existing.

| Area | Perubahan |
|---|---|
| Landing | Section Portal Terpadu SIAKAD OCEP dihapus dari JSX. Ditambahkan alur registrasi dan periode aktual dari endpoint publik. CTA menuju login/registrasi. Testimoni yang belum terverifikasi, klaim sertifikasi pasti, badge program aktif statis, dan afiliasi yang tidak dikonfirmasi dihapus/diperbaiki. Foto ilustratif diberi penjelasan. |
| Login | Dua kolom branding/form pada desktop, satu kolom pada mobile; satu email/password, show/hide, loading/error, empat role otomatis, tanpa tombol role atau kredensial contoh. |
| Registrasi | Form akun mahasiswa: nama, email kampus, telepon, password/konfirmasi, domain budiluhur.ac.id, validasi, pesan berhasil dan navigasi login. Form program dipisahkan. |
| Layout | Sidebar navy berkelompok, collapse desktop dengan title tooltip, drawer mobile dengan overlay/Escape/focus management, scroll independen; header breadcrumb dan profil/logout; footer tahun dinamis. |
| Komponen | PageHeader, Field, RecordForm, Badge, DataTable, Empty, Skeleton, ErrorState, Modal native dialog, konfirmasi dan notifikasi aktual dipakai ulang. |
| Tabel | Pencarian, filter status bila relevan, sorting, total data, pagination 10 baris, dan scroll tabel terkontrol. Data saat ini kecil dan berasal dari satu payload konsolidasi; pagination server untuk volume besar belum dibenchmark. |
| Form | Label terhubung input, indikator wajib, validasi browser/backend, disabled/loading, proteksi submit ganda, error tanpa menghilangkan isian. Dialog tidak terpotong pada 320 px. |
| Dokumen | Preview hanya biner asli PDF/gambar, unduhan dokumen lain; tidak lagi membuat KTM, surat, bukti pendaftaran, atau sertifikat simulasi. |
| Dashboard Koordinator | Ringkasan antrean verifikasi/seleksi/kapasitas/kelulusan, grafik registrasi/status berbasis data, jadwal, materi, pengumuman, dan calon lolos belum ditempatkan. |
| Dashboard Kaprodi | Ringkasan calon dalam penugasan, validasi administrasi, keputusan seleksi dan data pendukung terbatas. |
| Dashboard Mentor | Kelas tugas, peserta, kelompok, pertemuan dan absensi belum lengkap; jadwal, materi, pengumuman, ringkasan kehadiran yang tercatat. |
| Dashboard Mahasiswa | Periode, kelengkapan berkas, pengajuan/administrasi/revisi, kelas, jadwal, materi, dan Zoom; tanpa hasil seleksi/kelulusan/absensi. |
| Responsive | Pemeriksaan pada 320, 375, 390, 768, 1024, 1280, 1440, 1920 px. Navbar landing 1024 px dirapatkan agar tidak overflow. Sidebar mengganti mode di bawah 1024 px. |
| Performa | Portal lazy-loaded melalui React.lazy; store dummy/local fallback dan parser Excel browser duplikat dihapus. Pencarian/sorting tidak memicu request backend tambahan. |

Kode login cepat, fallback autentikasi/local store, reset demo, status teknis koneksi, data operasional browser palsu, serta CSS portal/sertifikat yang sudah tidak dipakai dihapus. `DocumentPreviewModal` lama diganti komponen dengan nama yang sama di `portal/ui.jsx`, yang hanya menampilkan file asli.

Lihat TESTING_REPORT.md untuk hasil yang benar-benar dijalankan dan batas pemeriksaannya. Screenshot pengujian lokal ada di `test-results/` (diabaikan Git), bukan bukti dokumentasi kegiatan OCEP.
