# Audit proses bisnis

PDF proses bisnis dibaca seluruhnya (7 halaman). ERD DBML dibaca seluruhnya dan dikonfirmasi sebagai acuan oleh pemilik proyek.

| Proses PDF | Sebelum | Implementasi sekarang |
|---|---|---|
| Akun dan login | Fallback data browser, login role/ID, bypass password contoh | Login email tunggal, password_verify, akun aktif, regenerasi session, role dari FK database |
| Registrasi mahasiswa | Akun sekaligus membuat pengajuan dengan nama dokumen buatan | Akun terpisah; domain budiluhur.ac.id; akun baru belum masuk antrean |
| Draft dan pengajuan | Pengajuan bisa berkas tidak lengkap; placeholder file | Draft boleh tanpa berkas; submit mensyaratkan tiga biner dan template; tgl_pengajuan aktual |
| Revisi | Upload pertama langsung mengubah status menunggu | Catatan revisi tetap ada selama perbaikan; pengajuan ulang eksplisit mengembalikan menunggu |
| Verifikasi Koordinator | Bisa diubah meski seleksi/penempatan sudah diproses | Hanya diajukan, status valid/revisi/ditolak, pencatat/waktu tersimpan; keputusan yang sudah diseleksi dilindungi |
| Seleksi Kaprodi | Calon input Kaprodi bisa melewati administrasi | Hanya setelah diajukan dan valid; penugasan spesifik; identitas dan waktu keputusan tersimpan |
| Input calon Kaprodi | Auto Lolos dengan dokumen simulasi | Akun dan draft calon; sumber diinput_kaprodi, penginput aktual, tetap harus melengkapi berkas dan diverifikasi |
| Kelas/mentor/kuota | Mentor dapat kosong; penempatan bisa dihapus | Mentor aktif wajib, kuota diperiksa dengan locking; penghapusan histori dicegah |
| Penempatan | Risiko perpindahan merusak histori absensi | Hanya diajukan+valid+lolos, periode cocok; satu penempatan; perpindahan lintas kelas ditolak sampai prosedur histori ditetapkan |
| Kelompok | Validasi dasar sudah tersedia | FK gabungan, transaksi, quota, class ownership; edit kelompok tersedia |
| Materi/Zoom | File metadata dapat dibuat tanpa upload | Koordinator mengunggah biner; edit/hapus metadata; scope kelas/periode; tautan HTTP(S) divalidasi |
| Jadwal pertemuan | Mentor dapat mengubah jadwal melalui pembuatan absensi | Jadwal dikelola Koordinator; absensi hanya untuk pertemuan existing |
| Absensi | Import langsung menimpa; jadwal bisa dibuat otomatis | Validasi peserta/kelas, empat status, satu baris per pertemuan, catatan evaluasi, pencatat/waktu |
| Excel | Parser/generator asli sudah ada, beberapa fallback browser | Parser/generator OOXML existing dipakai ulang; preview server, error per baris, deteksi duplikasi, konfirmasi overwrite, template/export |
| Monitoring | Mentor mendapat JSON global, Kaprodi scope luas | Roster/absensi/riwayat mentor dibatasi kelas tugas; Kaprodi terbatas calon sendiri/penugasan eksplisit |
| Mahasiswa | Sebagian batasan sudah ada, UI dan fallback bocor | Hanya data sendiri; tidak mengirim absensi, keputusan seleksi, keputusan kelulusan, dan catatan internal terkait |
| Kelulusan | Dapat ditetapkan sebelum periode berakhir | Keputusan manual Koordinator setelah tanggal selesai, status lulus; tidak ada ambang kehadiran otomatis |
| Riwayat | Data multi-periode sudah tersedia | Histori dipertahankan, NIM konsisten, alumni tidak dilarang mendaftar ulang secara permanen |
| Role | Belum melindungi Koordinator terakhir | Perubahan tercatat, FK role log diselaraskan, perubahan terakhir yang menghilangkan semua Koordinator aktif ditolak |
| Dokumen privat | Upload anonim, pemeriksaan nama file lemah, dokumen simulasi | Upload harus login, MIME/ekstensi/ukuran, nama acak, ownership server, unduhan terotorisasi, akses langsung ditolak |

Kebijakan yang belum ditetapkan: cakupan organisasi program studi, kriteria objektif Lulus, pengaktifan Tidak Lulus, pengulangan program alumni, serta perpindahan kelas yang sudah memiliki histori. Penugasan Kaprodi dilakukan eksplisit oleh Koordinator; tidak memberi akses global. Mentor kelompok tambahan di luar mentor kelas belum diberi perluasan akses otomatis; batas aman tetap kelas tugas utama.

Data warisan yang tidak sesuai urutan tanggal dilaporkan dalam DATABASE_AUDIT.md dan tidak dikoreksi dengan keputusan bisnis buatan. Tidak ada sertifikat atau dokumen resmi simulasi yang dihasilkan oleh aplikasi.
