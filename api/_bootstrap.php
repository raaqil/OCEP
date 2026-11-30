<?php
/**
 * Bootstrap Inti, Koneksi PDO MySQL, Session Security & Middleware RBAC (4 Role Final)
 * Skema 13 Tabel: roles, users, log_perubahan_role, periode_ocep, pengumuman,
 * dokumen_template, pendaftaran_mhs, kelas, kelompok_diskusi, peserta_kelas,
 * materi, pertemuan, absensi.
 */

error_reporting(E_ALL);
ini_set('display_errors', '0');

$isDirectFileDownload = (basename($_SERVER['SCRIPT_NAME'] ?? '') === 'file.php')
    || (isset($_GET['action']) && $_GET['action'] === 'export_xlsx');

if (!$isDirectFileDownload) {
    header('Content-Type: application/json; charset=utf-8');
}
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');

$allowedOrigins = [
    'http://localhost',
    'http://localhost:5173',
    'http://127.0.0.1',
    'http://127.0.0.1:5173',
];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Access-Control-Allow-Credentials: true');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-OCEP-Request');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if (session_status() === PHP_SESSION_NONE) {
    session_name('OCEPSESSID');
    session_set_cookie_params([
        'lifetime' => 86400,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function send_json(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function send_error(string $message, int $status = 400): void
{
    send_json(['ok' => false, 'error' => $message], $status);
}

function require_csrf_header(): void
{
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (in_array($method, ['POST', 'PUT', 'DELETE'], true)) {
        $hdr = $_SERVER['HTTP_X_OCEP_REQUEST'] ?? '';
        if ($hdr !== '1') {
            send_error('Permintaan ditolak: Header keamanan X-OCEP-Request tidak valid.', 403);
        }
    }
}

function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function get_pdo(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $host = '127.0.0.1';
    $port = 3306;
    $user = 'root';
    $pass = '';
    $dbName = 'ocep_db';

    try {
        $pdo = new PDO("mysql:host=$host;port=$port;charset=utf8mb4", $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        $pdo->exec("CREATE DATABASE IF NOT EXISTS `$dbName` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        $pdo->exec("USE `$dbName`");
        ensure_schema_and_seed($pdo);
        return $pdo;
    } catch (Throwable $e) {
        error_log('OCEP DB Connection Error: ' . $e->getMessage());
        send_error('Layanan database MySQL sedang tidak tersedia.', 500);
    }
}

function ensure_schema_and_seed(PDO $pdo, bool $forceReset = false): void
{
    if (!$forceReset) {
        try {
            $check = $pdo->query("SHOW TABLES LIKE 'peserta_kelas'")->fetchColumn();
            if ($check) {
                $roleCount = (int) $pdo->query('SELECT COUNT(*) FROM `roles`')->fetchColumn();
                if ($roleCount === 4) {
                    return;
                }
            }
        } catch (Throwable $e) {
            // Lanjutkan migrasi penuh jika tabel belum lengkap
        }
    }

    $sqlFile = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'ocep_db.sql';
    if (!is_file($sqlFile)) {
        throw new RuntimeException('File skema database/ocep_db.sql tidak ditemukan.');
    }
    $sql = file_get_contents($sqlFile);
    $pdo->exec($sql);
    $pdo->exec('USE `ocep_db`');
}

function get_role_id(PDO $pdo, string $roleName): int
{
    $roleName = strtolower(trim($roleName));
    $stmt = $pdo->prepare('SELECT `id_role` FROM `roles` WHERE `nama_role` = ? LIMIT 1');
    $stmt->execute([$roleName]);
    $id = $stmt->fetchColumn();
    if (!$id) {
        send_error("Role '$roleName' tidak valid. Hanya koordinator, mentor, mahasiswa, dan kaprodi yang diizinkan.", 422);
    }
    return (int) $id;
}

function assert_mentor_owns_class(PDO $pdo, array $me, string $classId): void
{
    if (($me['role'] ?? '') !== 'mentor') {
        return;
    }
    $stmt = $pdo->prepare('SELECT `id_mentor` FROM `kelas` WHERE `id_kelas` = ? LIMIT 1');
    $stmt->execute([$classId]);
    $ownerMentorId = $stmt->fetchColumn();
    if (!$ownerMentorId || $ownerMentorId !== $me['id']) {
        send_error('Akses ditolak: Mentor hanya dapat mengelola kelas yang ditugaskan kepadanya.', 403);
    }
}

function get_active_periode(PDO $pdo): array
{
    $stmt = $pdo->query("
        SELECT * FROM `periode_ocep`
        ORDER BY FIELD(`status_periode`, 'berjalan', 'pendaftaran', 'selesai', 'draft', 'ditutup'), `tanggal_mulai` DESC
        LIMIT 1
    ");
    $row = $stmt->fetch();
    if ($row) {
        return $row;
    }
    return [
        'id_periode' => 'prd-2026-b1',
        'nama_periode' => 'Batch 1 - Semester Ganjil 2026/2027 (UBL x Japan)',
        'tanggal_buka_pendaftaran' => '2026-10-01',
        'tanggal_tutup_pendaftaran' => '2026-10-31',
        'tanggal_mulai' => '2026-11-01',
        'tanggal_selesai' => '2026-12-20',
        'status_periode' => 'berjalan',
    ];
}

function build_private_file_url(string $folder, string $fileName, string $ownerId): string
{
    if ($fileName === '') {
        return '';
    }
    return './api/file.php?folder=' . rawurlencode($folder)
        . '&file=' . rawurlencode(basename($fileName))
        . '&owner=' . rawurlencode($ownerId);
}

function format_verif_label(string $statusVerif): string
{
    $map = [
        'valid' => 'Terverifikasi',
        'revisi' => 'Perlu Revisi',
        'ditolak' => 'Ditolak',
        'menunggu' => 'Menunggu Verifikasi',
    ];
    return $map[$statusVerif] ?? 'Menunggu Verifikasi';
}

function parse_verif_code(string $input): string
{
    $v = strtolower(trim($input));
    if ($v === 'valid' || $v === 'terverifikasi') return 'valid';
    if ($v === 'revisi' || $v === 'perlu revisi') return 'revisi';
    if ($v === 'ditolak') return 'ditolak';
    return 'menunggu';
}

function format_seleksi_label(string $statusSeleksi): string
{
    $map = [
        'lolos' => 'Lolos',
        'tidak_lolos' => 'Tidak Lolos',
        'menunggu' => 'Menunggu',
    ];
    return $map[$statusSeleksi] ?? 'Menunggu';
}

function parse_seleksi_code(string $input): string
{
    $v = strtolower(trim($input));
    if ($v === 'lolos') return 'lolos';
    if ($v === 'tidak_lolos' || $v === 'tidak lolos') return 'tidak_lolos';
    return 'menunggu';
}

function format_kelulusan_label(string $statusKelulusan): string
{
    $map = [
        'lulus' => 'Lulus',
        'tidak_lulus' => 'Tidak Lulus',
        'aktif' => 'Aktif',
    ];
    return $map[$statusKelulusan] ?? 'Aktif';
}

function parse_kelulusan_code(string $input): string
{
    $v = strtolower(trim($input));
    if ($v === 'lulus' || $v === 'selesai') return 'lulus';
    if ($v === 'tidak_lulus' || $v === 'tidak lulus' || $v === 'belum selesai') return 'tidak_lulus';
    return 'aktif';
}

/**
 * Memetakan baris gabungan users + roles + pendaftaran_mhs + peserta_kelas
 * Menerapkan BATASAN KETAT MAHASISWA: menyembunyikan status_seleksi_prodi dan status_kelulusan jika viewerRole === 'mahasiswa'.
 */
function map_user_row(array $row, string $viewerRole = 'koordinator'): array
{
    $role = $row['nama_role'] ?? 'mahasiswa';
    $userId = $row['id_user'];
    $nim = $row['nim'] ?: ($row['kode_identitas'] ?: '-');
    $registeredAt = $row['tgl_daftar'] ?: substr((string) ($row['created_at'] ?? date('Y-m-d')), 0, 10);

    $fileKtm = (string) ($row['file_ktm'] ?? '');
    $fileJadwal = (string) ($row['file_jadwal'] ?? '');
    $fileKomitmen = (string) ($row['file_komitmen'] ?? '');

    $docs = [];
    if ($role === 'mahasiswa') {
        $docs = [
            'ktm' => [
                'name' => $fileKtm !== '' ? basename($fileKtm) : '',
                'url' => build_private_file_url('ktm', $fileKtm, $userId),
                'uploadedAt' => $registeredAt,
                'size' => '410 KB',
            ],
            'jadwal' => [
                'name' => $fileJadwal !== '' ? basename($fileJadwal) : '',
                'url' => build_private_file_url('jadwal', $fileJadwal, $userId),
                'uploadedAt' => $registeredAt,
                'size' => '310 KB',
            ],
            'komitmen' => [
                'name' => $fileKomitmen !== '' ? basename($fileKomitmen) : '',
                'url' => build_private_file_url('komitmen', $fileKomitmen, $userId),
                'uploadedAt' => $registeredAt,
                'size' => '485 KB',
                'statement' => (string) ($row['pernyataan_komitmen'] ?? ''),
                'templateId' => $row['id_template_komitmen'] ?? 'tpl-1',
            ],
        ];
    }

    $statusVerifCode = $row['status_verif_admin'] ?? 'menunggu';
    $statusPengajuan = $row['status_pengajuan'] ?? 'diajukan';
    $sumberPendaftaran = $row['sumber_pendaftaran'] ?? 'mandiri';

    $mapped = [
        'id' => $userId,
        'id_pendaftaran' => $row['id_pendaftaran'] ?? null,
        'id_periode' => $row['id_periode'] ?? null,
        'id_peserta' => $row['id_peserta'] ?? null,
        'nim' => $nim,
        'name' => $row['nama_lengkap'],
        'email' => $row['email'],
        'phone' => $row['no_telp'] ?? '',
        'dosenPa' => $row['nama_dosen_pa'] ?? '-',
        'role' => $role,
        'isActive' => (bool) ($row['is_active'] ?? 1),
        'regNumber' => $row['no_registrasi'] ?? '',
        'registeredAt' => $registeredAt,
        'statusPengajuan' => $statusPengajuan,
        'sumberPendaftaran' => $sumberPendaftaran,
        'statusVerifAdmin' => $statusVerifCode,
        'verificationStatus' => format_verif_label($statusVerifCode),
        'catatanVerifAdmin' => $row['catatan_verif_admin'] ?? '',
        'tglVerifAdmin' => $row['tgl_verif_admin'] ?? null,
        'classId' => $row['id_kelas'] ?? '',
        'groupId' => $row['id_kelompok'] ?? '',
        'documents' => $docs,
    ];

    // BATASAN KETAT MAHASISWA:
    // Mahasiswa DILARANG keras melihat status hasil seleksi Kaprodi (lolos/tidak_lolos) maupun status akhir kelulusan (lulus/tidak_lulus)
    if ($viewerRole !== 'mahasiswa') {
        $statusSeleksiCode = $row['status_seleksi_prodi'] ?? 'menunggu';
        $statusKelulusanCode = $row['status_kelulusan'] ?? 'aktif';

        $mapped['statusSeleksiProdi'] = $statusSeleksiCode;
        $mapped['selectionStatus'] = format_seleksi_label($statusSeleksiCode);
        $mapped['catatanSeleksiProdi'] = $row['catatan_seleksi_prodi'] ?? '';
        $mapped['tglSeleksiProdi'] = $row['tgl_seleksi_prodi'] ?? null;

        $mapped['statusKelulusan'] = $statusKelulusanCode;
        $mapped['completionStatus'] = format_kelulusan_label($statusKelulusanCode);
        $mapped['catatanKelulusan'] = $row['catatan_kelulusan'] ?? '';
        $mapped['disetujuiPada'] = $row['disetujui_pada'] ?? null;
    }

    return $mapped;
}

function fetch_joined_users(PDO $pdo, ?string $onlyUserId = null): array
{
    $activePeriode = get_active_periode($pdo);
    $periodeId = $activePeriode['id_periode'];

    $sql = "
        SELECT
            u.`id_user`, u.`id_role`, u.`kode_identitas`, u.`nama_lengkap`, u.`email`,
            u.`password`, u.`no_telp`, u.`is_active`, u.`created_at`,
            r.`nama_role`,
            pm.`id_pendaftaran`, pm.`id_periode`, pm.`no_registrasi`, pm.`nim`, pm.`nama_dosen_pa`,
            pm.`file_ktm`, pm.`file_jadwal`, pm.`id_template_komitmen`, pm.`file_komitmen`,
            pm.`pernyataan_komitmen`, pm.`status_pengajuan`, pm.`sumber_pendaftaran`, pm.`diinput_oleh`,
            pm.`status_verif_admin`, pm.`id_admin_verifikator`, pm.`catatan_verif_admin`, pm.`tgl_verif_admin`,
            pm.`status_seleksi_prodi`, pm.`id_kaprodi_seleksi`, pm.`catatan_seleksi_prodi`, pm.`tgl_seleksi_prodi`,
            pm.`tgl_daftar`,
            pk.`id_peserta`, pk.`id_kelas`, pk.`id_kelompok`, pk.`status_kelulusan`,
            pk.`catatan_kelulusan`, pk.`disetujui_oleh`, pk.`disetujui_pada`
        FROM `users` u
        INNER JOIN `roles` r ON r.`id_role` = u.`id_role`
        LEFT JOIN `pendaftaran_mhs` pm ON pm.`id_user` = u.`id_user` AND pm.`id_periode` = :periode_id
        LEFT JOIN `peserta_kelas` pk ON pk.`id_pendaftaran` = pm.`id_pendaftaran`
    ";

    if ($onlyUserId !== null) {
        $sql .= " WHERE u.`id_user` = :uid LIMIT 1";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':periode_id' => $periodeId, ':uid' => $onlyUserId]);
        return $stmt->fetchAll();
    }

    $sql .= " ORDER BY u.`created_at` ASC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([':periode_id' => $periodeId]);
    return $stmt->fetchAll();
}

function session_user(PDO $pdo): ?array
{
    $uid = $_SESSION['user_id'] ?? null;
    if (!$uid) {
        return null;
    }
    $rows = fetch_joined_users($pdo, $uid);
    if (empty($rows)) {
        unset($_SESSION['user_id']);
        return null;
    }
    $row = $rows[0];
    $viewerRole = $row['nama_role'] ?? 'mahasiswa';
    return map_user_row($row, $viewerRole);
}

function require_auth(PDO $pdo): array
{
    $user = session_user($pdo);
    if (!$user) {
        send_error('Sesi Anda belum aktif atau telah berakhir. Silakan login kembali.', 401);
    }
    return $user;
}

function require_roles(PDO $pdo, array $allowedRoles): array
{
    $user = require_auth($pdo);
    if (!in_array($user['role'], $allowedRoles, true)) {
        send_error('Akses ditolak: Role "' . $user['role'] . '" tidak memiliki otorisasi untuk tindakan ini.', 403);
    }
    return $user;
}

/**
 * Mengambil seluruh data portal sesuai hak akses (RBAC) pengguna yang sedang login
 */
function data_for_user(PDO $pdo, ?array $me): array
{
    $viewerRole = $me['role'] ?? 'koordinator';
    $allUserRows = fetch_joined_users($pdo);
    $users = [];

    if ($me && $viewerRole === 'mahasiswa') {
        foreach ($allUserRows as $r) {
            if ($r['id_user'] === $me['id']) {
                $users[] = map_user_row($r, 'mahasiswa');
            }
        }
    } elseif ($me && $viewerRole === 'kaprodi') {
        // Kaprodi melihat pendaftaran yang status verifikasi administrasinya sudah 'valid' atau yang diinput oleh Kaprodi, serta akun staf
        foreach ($allUserRows as $r) {
            $rRole = $r['nama_role'] ?? 'mahasiswa';
            if ($rRole !== 'mahasiswa') {
                $users[] = map_user_row($r, 'kaprodi');
            } else {
                $verif = $r['status_verif_admin'] ?? 'menunggu';
                $sumber = $r['sumber_pendaftaran'] ?? 'mandiri';
                if ($verif === 'valid' || $sumber === 'diinput_kaprodi') {
                    $users[] = map_user_row($r, 'kaprodi');
                }
            }
        }
    } else {
        foreach ($allUserRows as $r) {
            $users[] = map_user_row($r, $viewerRole);
        }
    }

    // Periode OCEP
    $periodRows = $pdo->query("SELECT * FROM `periode_ocep` ORDER BY `tanggal_mulai` DESC")->fetchAll();
    $periods = array_map(fn($p) => [
        'id' => $p['id_periode'],
        'name' => $p['nama_periode'],
        'openRegDate' => $p['tanggal_buka_pendaftaran'],
        'closeRegDate' => $p['tanggal_tutup_pendaftaran'],
        'startDate' => $p['tanggal_mulai'],
        'endDate' => $p['tanggal_selesai'],
        'status' => $p['status_periode'],
        'createdBy' => $p['dibuat_oleh'],
    ], $periodRows);
    $activePeriode = get_active_periode($pdo);

    // Kelas
    $classRows = $pdo->query("
        SELECT k.*, u.`nama_lengkap` AS `mentor_user_name`, p.`nama_periode`
        FROM `kelas` k
        LEFT JOIN `users` u ON u.`id_user` = k.`id_mentor`
        LEFT JOIN `periode_ocep` p ON p.`id_periode` = k.`id_periode`
        ORDER BY k.`id_kelas` ASC
    ")->fetchAll();
    $classes = array_map(fn($c) => [
        'id' => $c['id_kelas'],
        'periodId' => $c['id_periode'],
        'periodName' => $c['nama_periode'] ?? '',
        'mentorId' => $c['id_mentor'] ?? '',
        'name' => $c['nama_kelas'],
        'day' => $c['jadwal_hari'],
        'time' => $c['jadwal_jam'],
        'schedule' => trim($c['jadwal_hari'] . ', ' . $c['jadwal_jam'], ', '),
        'mentor' => $c['nama_mentor_display'] ?: ($c['mentor_user_name'] ?: 'Tim Mentor OCEP'),
        'quota' => (int) $c['kuota_maksimal'],
        'zoomLink' => $c['link_zoom_kelas'] ?? '',
        'level' => $c['level_kelas'] ?? 'Intermediate Conversational',
    ], $classRows);

    // Kelompok Diskusi
    $groupRows = $pdo->query("
        SELECT g.*, u.`nama_lengkap` AS `mentor_name`
        FROM `kelompok_diskusi` g
        LEFT JOIN `users` u ON u.`id_user` = g.`id_mentor`
        ORDER BY g.`id_kelompok` ASC
    ")->fetchAll();
    $groups = array_map(fn($g) => [
        'id' => $g['id_kelompok'],
        'classId' => $g['id_kelas'],
        'name' => $g['nama_kelompok'],
        'quota' => (int) ($g['kuota_kelompok'] ?? 10),
        'mentorId' => $g['id_mentor'] ?? '',
        'waLink' => $g['link_wa_kelompok'] ?? '',
        'topic' => $g['topik_bahasan'] ?: 'Cross-Cultural Discussion',
        'facilitator' => $g['fasilitator'] ?: ($g['mentor_name'] ?: 'Mentor OCEP'),
    ], $groupRows);

    // Materi Pembelajaran (Mahasiswa hanya melihat materi kelas miliknya)
    $matRows = $pdo->query("
        SELECT m.*, u.`nama_lengkap` AS `uploader_name`
        FROM `materi` m
        LEFT JOIN `users` u ON u.`id_user` = m.`diunggah_oleh`
        ORDER BY m.`created_at` DESC
    ")->fetchAll();
    if ($me && $viewerRole === 'mahasiswa') {
        $myClassId = $me['classId'] ?? '';
        $matRows = array_values(array_filter($matRows, fn($m) => $myClassId !== '' && $m['id_kelas'] === $myClassId));
    }
    $materials = array_map(fn($m) => [
        'id' => $m['id_materi'],
        'classId' => $m['id_kelas'],
        'title' => $m['judul_materi'],
        'category' => $m['kategori_topik'] ?: 'English Conversation',
        'uploadedBy' => $m['uploader_name'] ?: 'Koordinator OCEP',
        'uploadedAt' => substr((string) $m['created_at'], 0, 10),
        'fileType' => $m['tipe_file'] ?: strtoupper(pathinfo((string) $m['file_path'], PATHINFO_EXTENSION) ?: 'PDF'),
        'fileName' => basename((string) $m['file_path']),
        'fileUrl' => './api/file.php?folder=materi&file=' . rawurlencode(basename((string) $m['file_path'])),
        'description' => $m['deskripsi'] ?? '',
    ], $matRows);

    // Dokumen Template (Koordinator melihat semua; role lain hanya yang aktif)
    $tplWhere = ($me && $viewerRole === 'koordinator') ? '' : 'WHERE dt.`is_active` = 1';
    $tplRows = $pdo->query("
        SELECT dt.*, u.`nama_lengkap` AS `uploader_name`
        FROM `dokumen_template` dt
        LEFT JOIN `users` u ON u.`id_user` = dt.`diunggah_oleh`
        $tplWhere
        ORDER BY dt.`created_at` DESC
    ")->fetchAll();
    $templates = array_map(fn($t) => [
        'id' => $t['id_template'],
        'title' => $t['judul_dokumen'],
        'category' => $t['jenis_dokumen'],
        'fileName' => basename((string) $t['file_path']),
        'fileUrl' => './api/file.php?folder=template&file=' . rawurlencode(basename((string) $t['file_path'])),
        'version' => $t['versi'] ?? 'v1.0',
        'isActive' => (bool) ($t['is_active'] ?? 1),
        'uploadedBy' => $t['uploader_name'] ?: 'Koordinator OCEP',
        'uploadedAt' => substr((string) $t['created_at'], 0, 10),
        'description' => $t['deskripsi'] ?? '',
    ], $tplRows);

    // Pengumuman & Link Zoom (Mahasiswa hanya melihat pengumuman umum / periode atau kelas miliknya)
    $annRows = $pdo->query("
        SELECT a.*, k.`nama_kelas`, p.`nama_periode`
        FROM `pengumuman` a
        LEFT JOIN `kelas` k ON k.`id_kelas` = a.`id_kelas`
        LEFT JOIN `periode_ocep` p ON p.`id_periode` = a.`id_periode`
        ORDER BY a.`created_at` DESC
    ")->fetchAll();
    if ($me && $viewerRole === 'mahasiswa') {
        $myClassId = $me['classId'] ?? '';
        $annRows = array_values(array_filter($annRows, fn($a) => empty($a['id_kelas']) || ($myClassId !== '' && $a['id_kelas'] === $myClassId)));
    }
    $announcements = array_map(fn($a) => [
        'id' => $a['id_pengumuman'],
        'periodId' => $a['id_periode'] ?? '',
        'periodName' => $a['nama_periode'] ?: 'Semua Periode',
        'classId' => $a['id_kelas'] ?? '',
        'title' => $a['judul'],
        'date' => $a['jadwal_tampil'] ?: substr((string) $a['created_at'], 0, 10),
        'zoomLink' => $a['link_zoom_umum'],
        'meetingId' => $a['meeting_id'] ?? '',
        'passcode' => $a['passcode'] ?? '',
        'targetClass' => $a['nama_kelas'] ?: 'Semua Kelas',
        'note' => $a['isi_konten'],
        'active' => true,
    ], $annRows);

    // Pertemuan Kelas
    $prtRows = $pdo->query("
        SELECT p.*, k.`nama_kelas`
        FROM `pertemuan` p
        INNER JOIN `kelas` k ON k.`id_kelas` = p.`id_kelas`
        ORDER BY p.`id_kelas` ASC, p.`pertemuan_ke` ASC
    ")->fetchAll();
    if ($me && $viewerRole === 'mahasiswa') {
        $myClassId = $me['classId'] ?? '';
        $prtRows = array_values(array_filter($prtRows, fn($p) => $myClassId !== '' && $p['id_kelas'] === $myClassId));
    }
    $sessions = array_map(fn($p) => [
        'id' => $p['id_pertemuan'],
        'classId' => $p['id_kelas'],
        'className' => $p['nama_kelas'],
        'sessionNumber' => (int) $p['pertemuan_ke'],
        'sessionLabel' => 'Pertemuan ' . (int) $p['pertemuan_ke'],
        'title' => $p['judul_materi'],
        'fileMateri' => $p['file_materi'] ?? '',
        'zoomLink' => $p['link_zoom_sesi'] ?? '',
        'date' => $p['tanggal_pertemuan'],
    ], $prtRows);

    // BATASAN KETAT MAHASISWA: Mahasiswa DILARANG KERAS mengakses data riwayat absensi!
    $attendance = [];
    if ($me && $viewerRole !== 'mahasiswa') {
        $attRows = $pdo->query("
            SELECT
                ab.`id_absensi`, ab.`id_pertemuan`, ab.`id_peserta`, ab.`status_kehadiran`,
                ab.`waktu_absen`, ab.`diinput_oleh`, ab.`catatan_evaluasi`,
                pr.`id_kelas`, pr.`pertemuan_ke`, pr.`tanggal_pertemuan`,
                pm.`id_user` AS `student_user_id`, pm.`nim`, u.`nama_lengkap` AS `student_name`
            FROM `absensi` ab
            INNER JOIN `pertemuan` pr ON pr.`id_pertemuan` = ab.`id_pertemuan`
            INNER JOIN `peserta_kelas` pk ON pk.`id_peserta` = ab.`id_peserta`
            INNER JOIN `pendaftaran_mhs` pm ON pm.`id_pendaftaran` = pk.`id_pendaftaran`
            INNER JOIN `users` u ON u.`id_user` = pm.`id_user`
            ORDER BY pr.`tanggal_pertemuan` DESC, pr.`pertemuan_ke` ASC
        ")->fetchAll();

        $statusDisplayMap = [
            'hadir' => 'Hadir',
            'izin' => 'Izin',
            'sakit' => 'Sakit',
            'alpa' => 'Alpa',
        ];

        $attendance = array_map(fn($a) => [
            'id' => $a['id_absensi'],
            'pertemuanId' => $a['id_pertemuan'],
            'pesertaId' => $a['id_peserta'],
            'studentId' => $a['student_user_id'],
            'nim' => $a['nim'],
            'studentName' => $a['student_name'],
            'classId' => $a['id_kelas'],
            'sessionNumber' => (int) $a['pertemuan_ke'],
            'session' => 'Pertemuan ' . (int) $a['pertemuan_ke'],
            'date' => $a['tanggal_pertemuan'],
            'statusCode' => $a['status_kehadiran'],
            'status' => $statusDisplayMap[$a['status_kehadiran']] ?? 'Hadir',
            'note' => $a['catatan_evaluasi'] ?? '',
            'recordedAt' => $a['waktu_absen'],
        ], $attRows);
    }

    // Riwayat Pendaftaran & Kelulusan Multi-Periode (RBAC diterapkan ketat)
    $regHistory = [];
    if ($me) {
        $regSql = "
            SELECT
                pm.`id_pendaftaran`, pm.`id_user`, pm.`id_periode`, pm.`no_registrasi`, pm.`nim`,
                pm.`nama_dosen_pa`, pm.`status_pengajuan`, pm.`sumber_pendaftaran`,
                pm.`status_verif_admin`, pm.`catatan_verif_admin`, pm.`status_seleksi_prodi`,
                pm.`catatan_seleksi_prodi`, pm.`tgl_daftar`,
                u.`nama_lengkap`, u.`email`, u.`no_telp`,
                pr.`nama_periode`, pr.`status_periode`,
                pk.`id_peserta`, pk.`id_kelas`, pk.`id_kelompok`, pk.`status_kelulusan`, pk.`catatan_kelulusan`, pk.`disetujui_pada`,
                k.`nama_kelas`
            FROM `pendaftaran_mhs` pm
            INNER JOIN `users` u ON u.`id_user` = pm.`id_user`
            INNER JOIN `periode_ocep` pr ON pr.`id_periode` = pm.`id_periode`
            LEFT JOIN `peserta_kelas` pk ON pk.`id_pendaftaran` = pm.`id_pendaftaran`
            LEFT JOIN `kelas` k ON k.`id_kelas` = pk.`id_kelas`
            ORDER BY pr.`tanggal_mulai` DESC, pm.`tgl_daftar` DESC
        ";
        $rawRegs = $pdo->query($regSql)->fetchAll();
        foreach ($rawRegs as $r) {
            if ($viewerRole === 'mahasiswa' && $r['id_user'] !== $me['id']) {
                continue;
            }
            if ($viewerRole === 'kaprodi' && $r['status_verif_admin'] !== 'valid' && $r['sumber_pendaftaran'] !== 'diinput_kaprodi') {
                continue;
            }
            $item = [
                'id' => $r['id_pendaftaran'],
                'userId' => $r['id_user'],
                'periodId' => $r['id_periode'],
                'periodName' => $r['nama_periode'],
                'periodStatus' => $r['status_periode'],
                'regNumber' => $r['no_registrasi'],
                'nim' => $r['nim'],
                'name' => $r['nama_lengkap'],
                'email' => $r['email'],
                'phone' => $r['no_telp'] ?? '',
                'dosenPa' => $r['nama_dosen_pa'] ?? '-',
                'statusPengajuan' => $r['status_pengajuan'],
                'sumberPendaftaran' => $r['sumber_pendaftaran'],
                'statusVerifAdmin' => $r['status_verif_admin'],
                'verificationStatus' => format_verif_label($r['status_verif_admin']),
                'catatanVerifAdmin' => $r['catatan_verif_admin'] ?? '',
                'registeredAt' => $r['tgl_daftar'],
                'pesertaId' => $r['id_peserta'],
                'classId' => $r['id_kelas'] ?? '',
                'className' => $r['nama_kelas'] ?? '',
                'groupId' => $r['id_kelompok'] ?? '',
            ];
            if ($viewerRole !== 'mahasiswa') {
                $item['statusSeleksiProdi'] = $r['status_seleksi_prodi'];
                $item['selectionStatus'] = format_seleksi_label($r['status_seleksi_prodi']);
                $item['catatanSeleksiProdi'] = $r['catatan_seleksi_prodi'] ?? '';
                $item['statusKelulusan'] = $r['status_kelulusan'] ?? 'aktif';
                $item['completionStatus'] = format_kelulusan_label($r['status_kelulusan'] ?? 'aktif');
                $item['catatanKelulusan'] = $r['catatan_kelulusan'] ?? '';
                $item['disetujuiPada'] = $r['disetujui_pada'] ?? null;
            }
            $regHistory[] = $item;
        }
    }

    // Log Perubahan Role (Hanya untuk Koordinator)
    $roleLogs = [];
    if ($me && $viewerRole === 'koordinator') {
        $logRows = $pdo->query("
            SELECT l.*, ut.`nama_lengkap` AS `target_name`, ut.`email` AS `target_email`,
                   ua.`nama_lengkap` AS `actor_name`
            FROM `log_perubahan_role` l
            LEFT JOIN `users` ut ON ut.`id_user` = l.`id_user_target`
            LEFT JOIN `users` ua ON ua.`id_user` = l.`diubah_oleh`
            ORDER BY l.`tgl_perubahan` DESC
            LIMIT 50
        ")->fetchAll();
        $roleLogs = array_map(fn($l) => [
            'id' => (int) $l['id_log'],
            'targetUserId' => $l['id_user_target'],
            'targetName' => $l['target_name'] ?? $l['id_user_target'],
            'targetEmail' => $l['target_email'] ?? '',
            'oldRole' => $l['role_lama'],
            'newRole' => $l['role_baru'],
            'changedBy' => $l['actor_name'] ?? $l['diubah_oleh'],
            'changedAt' => $l['tgl_perubahan'],
        ], $logRows);
    }

    return [
        'users' => $users,
        'registrations' => $regHistory,
        'periods' => $periods,
        'activePeriod' => [
            'id' => $activePeriode['id_periode'],
            'name' => $activePeriode['nama_periode'],
            'status' => $activePeriode['status_periode'],
            'openRegDate' => $activePeriode['tanggal_buka_pendaftaran'],
            'closeRegDate' => $activePeriode['tanggal_tutup_pendaftaran'],
            'startDate' => $activePeriode['tanggal_mulai'],
            'endDate' => $activePeriode['tanggal_selesai'],
        ],
        'classes' => $classes,
        'groups' => $groups,
        'materials' => $materials,
        'templates' => $templates,
        'announcements' => $announcements,
        'sessions' => $sessions,
        'attendance' => $attendance,
        'roleLogs' => $roleLogs,
    ];
}
