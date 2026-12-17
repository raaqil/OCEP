# Menjalankan dan menerapkan OCEP

Stack tetap React 19 / JavaScript / Tailwind 4 / Vite 6 dan PHP PDO / MariaDB / Apache XAMPP. Versi yang diperiksa: PHP 8.3.29, MariaDB 10.4.32, Apache 2.4.58, Node 22.18.0. Tidak memakai TypeScript, Laravel, atau backend Node.

## Lingkungan lokal existing

Project berada di `C:\xampp\htdocs\OCEP`. Aktifkan Apache dan MySQL utama XAMPP pada port 3306. Instance MySQL proyek lain pada port 3307 tidak digunakan atau dihentikan.

```powershell
cd C:\xampp\htdocs\OCEP
npm.cmd ci
npm.cmd run dev
```

Frontend Vite tersedia di alamat yang ditampilkan, biasanya `http://localhost:5173`. `/api` diproksikan ke `http://localhost/OCEP`, sehingga Apache harus aktif. Gunakan host yang konsisten saat menguji login; jangan berganti antara localhost dan 127.0.0.1 di tengah session.

Konfigurasi default backend: host 127.0.0.1, port 3306, database ocep_db, user root, password kosong (XAMPP lokal existing). Environment `OCEP_DB_HOST`, `OCEP_DB_PORT`, `OCEP_DB_NAME`, `OCEP_DB_USER`, dan `OCEP_DB_PASSWORD` dapat menggantinya. Kredensial hanya dibaca PHP, tidak masuk bundle frontend. Jangan memakai konfigurasi root tanpa password untuk hosting publik.

`OCEP_STUDENT_EMAIL_DOMAINS` dapat mengatur daftar domain dipisahkan koma; default yang dikonfirmasi adalah `budiluhur.ac.id`. Jika mengubah kebijakan domain di masa depan, sesuaikan pula petunjuk/validasi di Auth.jsx. Tidak ada definisi organisasi program studi baru; Koordinator menugaskan Kaprodi per pendaftaran.

## Database existing

Migrasi pada mesin ini **sudah diterapkan**. Jangan mengimpor ulang skema atau backup ke database existing.

Untuk pemasangan perubahan pada salinan/mesin lain, hentikan penulisan dan buat backup terlebih dahulu:

```powershell
& C:\xampp\mysql\bin\mysqldump.exe --host=127.0.0.1 --user=root --single-transaction --routines --triggers --result-file=C:\lokasi-privat\ocep-before.sql ocep_db
& C:\xampp\mysql\bin\mysql.exe --host=127.0.0.1 --user=root --execute="SOURCE C:/xampp/htdocs/OCEP/database/migrations/20261214_integrity.sql"
& C:\xampp\mysql\bin\mysql.exe --host=127.0.0.1 --user=root --execute="SOURCE C:/xampp/htdocs/OCEP/database/migrations/20261214_roles.sql"
```

Buat folder backup yang dipilih terlebih dahulu dan gunakan akun/kredensial yang sesuai. DDL MariaDB melakukan implicit commit; berhenti dan teliti setiap error sebelum melanjutkan. Periksa DATA_AUDIT melalui `php scripts/database-audit.php` (nama dokumen hasil: DATABASE_AUDIT.md). Backup lokal sebelum audit tersedia di `C:\Users\HP\.codex\backups\OCEP\before-audit-20261214.sql`.

## Instalasi baru

`database/ocep_db.sql` sekarang hanya struktur final tanpa DROP TABLE, data demo, atau kredensial contoh. Buat database kosong `ocep_db` ber-charset utf8mb4, pilih database tersebut di phpMyAdmin, lalu impor skema. Jangan gunakan prosedur ini pada database existing.

Buat akun Koordinator awal dari terminal lokal:

```powershell
& C:\xampp\php\php.exe scripts/account.php create
```

Isi email, password kuat, role `koordinator`, dan nama. Script ini juga menyiapkan empat role jika database masih baru. Setelah itu gunakan Manajemen Pengguna untuk akun staff lainnya. Akun dan hash existing pada mesin ini tetap dipertahankan; tidak ada kata sandi demo atau bypass. Bila pemilik lupa password akun lokalnya, gunakan perintah CLI berikut dan pilih password sendiri:

```powershell
& C:\xampp\php\php.exe scripts/account.php set-password
```

## Build Apache

```powershell
npm.cmd run build
```

Buka `http://localhost/OCEP/`. `.htaccess` menangani routing SPA ke dist tanpa loop, termasuk refresh `/OCEP/dashboard/{role}/{menu}`. Dibutuhkan mod_rewrite, AllowOverride All, dan mod_php pada konfigurasi XAMPP existing. Batas upload aplikasi 10 MB dan post 12 MB ditetapkan lokal melalui `.htaccess`; PHP CLI/built-in server memerlukan opsi `-d` yang setara.

Untuk deployment PHP, sertakan `dist/`, `api/`, `uploads/.htaccess`, dan `.htaccess` project. Berkas upload harus disimpan di storage yang dapat ditulis PHP dan tetap tidak dapat diakses langsung. Folder database, scripts, dokumentasi, .git dan helper API ditolak melalui Apache. Endpoint `file.php` adalah jalur unduhan resmi yang memeriksa authorization.

Jangan menjalankan `npm run preview` sebagai pengganti Apache PHP; preview hanya menyajikan aset frontend. Untuk hosting publik, konfigurasikan HTTPS, user database terbatas, session cookie secure, dan origin frontend yang sesuai sebelum memindahkan aplikasi dari localhost.

## Pengujian

```powershell
python scripts/qa.py
```

Script membuat database bernama `ocep_test_<acak>` dan PHP server khusus port 8091 dengan environment database terisolasi. Database existing tidak di-reset. Fixtures/kata sandi pengujian hanya disimpan di direktori privat `.codex/backups/OCEP`. Script sengaja mempertahankan server pengujian pada keberhasilan agar pemeriksaan browser dapat dilanjutkan; hentikan PID yang tercatat dalam `qa-state.json` setelah selesai. Jangan menjalankan dua pengujian pada port yang sama.

Untuk browser QA, jalankan Vite terpisah dengan `$env:OCEP_API_TARGET='http://127.0.0.1:8091'`, serta Playwright dari instalasi lokal melalui environment `OCEP_PLAYWRIGHT_MODULE`; opsi `OCEP_BROWSER_PATH` dapat menunjuk browser yang tersedia. Jalankan `node scripts/browser-qa.mjs`. Override target ini hanya untuk proses pengujian; hapus environment tersebut sebelum development normal. Hasil JSON ada di documentation, screenshot di test-results.

## Rollback

Uji di salinan database. Jalankan `20261214_roles_rollback.sql`, kemudian `20261214_rollback.sql`, dan terapkan kode versi yang cocok dalam maintenance window. Rollback menahan kolom baru supaya pengajuan/timestamp baru tidak hilang. Untuk pemulihan penuh, restore backup ke database terpisah dan rekonsiliasi data yang dibuat setelah backup; jangan menimpa produksi secara langsung.

Skema tetap memakai ID bisnis VARCHAR existing. Konversi fisik semua ID ke INT AUTO_INCREMENT memerlukan pemetaan dan validasi terpisah. Berkas contoh yang binernya belum ada harus diunggah pengelola/pemilik yang berwenang; sistem tidak membuat isi dokumen pengganti.
