<?php
require_once __DIR__ . '/_bootstrap.php';

$pdo = get_pdo();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $me = session_user($pdo);
    if (!$me) {
        // Sebelum login, kembalikan akun ringkas untuk tombol Demo Login Cepat tanpa membocorkan data sensitif
        $demoUsers = $pdo->query("
            SELECT u.`id_user`, u.`kode_identitas`, u.`nama_lengkap`, u.`email`, r.`nama_role`, pm.`nim`
            FROM `users` u
            INNER JOIN `roles` r ON r.`id_role` = u.`id_role`
            LEFT JOIN `pendaftaran_mhs` pm ON pm.`id_user` = u.`id_user`
            ORDER BY u.`created_at` ASC
        ")->fetchAll();

        $templates = $pdo->query("SELECT * FROM `dokumen_template` WHERE `is_active` = 1 ORDER BY `created_at` DESC")->fetchAll();

        send_json([
            'ok' => true,
            'authenticated' => false,
            'user' => null,
            'data' => [
                'users' => array_map(fn($u) => [
                    'id' => $u['id_user'],
                    'nim' => $u['nim'] ?: ($u['kode_identitas'] ?: '-'),
                    'name' => $u['nama_lengkap'],
                    'email' => $u['email'],
                    'role' => $u['nama_role'],
                ], $demoUsers),
                'periods' => [],
                'classes' => [],
                'groups' => [],
                'materials' => [],
                'templates' => array_map(fn($t) => [
                    'id' => $t['id_template'],
                    'title' => $t['judul_dokumen'],
                    'category' => $t['jenis_dokumen'],
                    'fileName' => basename((string) $t['file_path']),
                    'description' => $t['deskripsi'] ?? '',
                ], $templates),
                'announcements' => [],
                'sessions' => [],
                'attendance' => [],
                'roleLogs' => [],
            ],
        ]);
    }

    send_json([
        'ok' => true,
        'authenticated' => true,
        'user' => $me,
        'data' => data_for_user($pdo, $me),
    ]);
}

require_csrf_header();
$body = read_json_body();
$action = $body['action'] ?? '';

if ($action === 'reset') {
    ensure_schema_and_seed($pdo, true);
    $_SESSION = [];
    send_json([
        'ok' => true,
        'message' => 'Database MySQL ocep_db (13 Tabel & 4 Role Final) berhasil di-reset ke kondisi awal.',
    ]);
}

send_error('Permintaan tidak dikenali.', 400);
