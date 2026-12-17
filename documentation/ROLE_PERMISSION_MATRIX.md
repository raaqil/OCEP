# Matriks kewenangan

Keempat peran: Koordinator, Kaprodi, Mentor, Mahasiswa. Admin adalah fungsi Koordinator. Menu frontend terpusat di `src/portal/menu.js`; route `/dashboard/{role}/{menu}` memeriksa role hasil session backend. PHP mengulang pemeriksaan setiap tindakan, termasuk role/keaktifan terbaru dari database.

| Endpoint / tindakan | Koordinator | Kaprodi | Mentor | Mahasiswa |
|---|---|---|---|---|
| public.php GET | Publik | Publik | Publik | Publik |
| auth.php login/logout/session | Ya | Ya | Ya | Ya |
| auth.php register | Registrasi publik hanya membuat Mahasiswa | Sama | Sama | Ya |
| index.php GET | Data operasional | Data sesuai penugasan | Data kelas tugas | Data sendiri |
| students: submit_registration/update_document | Tidak | Tidak | Tidak | Milik sendiri; draft/revisi |
| students: update_profile | Profil sendiri | Profil sendiri | Profil sendiri | Profil sendiri |
| students: verify | Ya | Tidak | Tidak | Tidak |
| students: assign_kaprodi | Ya | Tidak | Tidak | Tidak |
| students: set_selection | Pantau saja | Calon tugas, diajukan+valid | Tidak | Tidak |
| students: add_candidate | Tidak | Ya, draft | Tidak | Tidak |
| students: assign_class | Ya, valid+lolos dan periode sama | Tidak | Tidak | Tidak |
| students: assign_group | Ya | Tidak | Kelas tugas | Tidak |
| students: set_completion | Ya, setelah akhir periode | Tidak | Tidak | Tidak |
| academic: period/class CRUD dan kuota | Ya | Tidak | Tidak | Tidak |
| academic: group create/update/delete | Ya | Tidak | Kelas tugas; tidak menetapkan mentor lain | Tidak |
| academic: session create/update | Ya | Tidak | Tidak | Tidak |
| academic: material/template/announcement CRUD | Ya | Tidak | Tidak | Tidak |
| academic: attendance_mark/import/export_xlsx | Ya | Baca melalui payload scope, tanpa export | Kelas tugas | Tidak |
| users: create/change_role/toggle_active | Ya | Tidak | Tidak | Tidak |
| upload: ktm/jadwal/komitmen | Tidak melalui upload mahasiswa | Tidak | Tidak | Upload sendiri |
| upload: materi/template/dokumen | Ya | Tidak | Tidak | Tidak |
| upload: xlsx_absensi | Ya | Tidak | Preview; penyimpanan melalui validasi academic | Tidak |
| file: ktm/jadwal/komitmen | Ya | Penugasan calon | Tidak | Milik sendiri |
| file: materi | Ya | Tidak (kebijakan belum ditetapkan) | Kelas tugas | Kelas keikutsertaan |
| file: template | Semua | Aktif | Aktif | Aktif |
| reset API / akses cepat / login role | Dihapus | Dihapus | Dihapus | Dihapus |

## Menu

- Koordinator: dashboard, pendaftaran/verifikasi, monitoring seleksi, periode, kelas/mentor, penempatan, kelompok, pertemuan, materi, pengumuman/Zoom, absensi/laporan, template, kelulusan, riwayat OCEP, pengguna/role, log role, profil, logout.
- Kaprodi: dashboard, data/seleksi mahasiswa, input calon, riwayat seleksi/OCEP, kelas/kelompok, monitoring absensi, profil, logout.
- Mentor: dashboard, kelas, jadwal, materi, pengumuman/Zoom, kelompok/peserta, input/rekap absensi, import, monitoring peserta, profil, logout.
- Mahasiswa: dashboard, pendaftaran, dokumen sendiri, kelas, jadwal, materi, pengumuman/Zoom, profil, logout.

Menu yang berhubungan digabung dalam halaman berfungsi, bukan ditambahkan sebagai placeholder. Template/dokumen pendaftaran tersedia melalui halaman template dan verifikasi. Pengaturan role dan penetapan mentor tersedia dalam pengguna dan kelas/kelompok.

## Scope dan respons

Kaprodi melihat calon dengan `COALESCE(id_kaprodi_penanggung_jawab,diinput_oleh)=session.user_id`. Roster dan absensi dibatasi calon tersebut. Mentor hanya kelas yang `id_mentor=session.user_id`. Mahasiswa hanya akun, registrasi, kelompok sendiri, materi/jadwal kelas, dan pengumuman umum/periode keikutsertaan/kelas yang sesuai. JSON Mahasiswa tidak memuat hasil seleksi, hasil akhir, persentase/rekap absensi, atau catatan seleksi/kelulusan. Hash password tidak dikirim.

401 untuk session tidak aktif; 403 untuk kewenangan/scope yang salah; 404 untuk endpoint/berkas tidak tersedia; 422 untuk input dan aturan bisnis; 409 untuk duplikasi email/konfirmasi overwrite; 429 untuk batas percobaan login. Endpoint helper PHP dan folder SQL/scripts/uploads dilindungi Apache dari akses langsung.
