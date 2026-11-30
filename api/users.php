<?php
require_once __DIR__ . '/_bootstrap.php';

$pdo = get_pdo();
require_csrf_header();

$method = $_SERVER['REQUEST_METHOD'] ?? 'POST';
if ($method !== 'POST' && $method !== 'PUT') {
    send_error('Metode HTTP tidak diizinkan.', 405);
}

$me = require_roles($pdo, ['koordinator']);
$body = read_json_body();
$action = $body['action'] ?? '';
$allowedRoles = ['koordinator', 'mentor', 'mahasiswa', 'kaprodi'];

if ($action === 'change_role') {
    $userId = trim((string) ($body['userId'] ?? ''));
    $newRole = strtolower(trim((string) ($body['role'] ?? '')));

    if ($userId === '' || !in_array($newRole, $allowedRoles, true)) {
        send_error('ID pengguna atau role tujuan tidak valid. Hanya koordinator, mentor, mahasiswa, dan kaprodi yang diizinkan.', 422);
    }

    $curStmt = $pdo->prepare("
        SELECT u.`id_user`, u.`nama_lengkap`, r.`nama_role` AS `old_role`
        FROM `users` u
        INNER JOIN `roles` r ON r.`id_role` = u.`id_role`
        WHERE u.`id_user` = ?
        LIMIT 1
    ");
    $curStmt->execute([$userId]);
    $targetUser = $curStmt->fetch();

    if (!$targetUser) {
        send_error('Pengguna tidak ditemukan.', 404);
    }

    $oldRole = $targetUser['old_role'];
    $newRoleId = get_role_id($pdo, $newRole);

    $pdo->beginTransaction();
    try {
        $upd = $pdo->prepare('UPDATE `users` SET `id_role` = ? WHERE `id_user` = ?');
        $upd->execute([$newRoleId, $userId]);

        if ($oldRole !== $newRole) {
            $log = $pdo->prepare("
                INSERT INTO `log_perubahan_role` (`id_user_target`, `role_lama`, `role_baru`, `diubah_oleh`, `tgl_perubahan`)
                VALUES (?, ?, ?, ?, NOW())
            ");
            $log->execute([$userId, $oldRole, $newRole, $me['id']]);
        }

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        send_error('Gagal mengubah role pengguna: ' . $e->getMessage(), 500);
    }

    $updatedMe = session_user($pdo);
    send_json([
        'ok' => true,
        'message' => "Role pengguna \"{$targetUser['nama_lengkap']}\" berhasil diubah dari \"$oldRole\" menjadi \"$newRole\" dan tercatat di log audit.",
        'user' => $updatedMe,
        'data' => data_for_user($pdo, $updatedMe),
    ]);
}

if ($action === 'create') {
    $nim = trim((string) ($body['nim'] ?? ''));
    $name = trim((string) ($body['name'] ?? ''));
    $email = trim((string) ($body['email'] ?? ''));
    $phone = trim((string) ($body['phone'] ?? ''));
    $role = strtolower(trim((string) ($body['role'] ?? 'mahasiswa')));
    $password = (string) ($body['password'] ?? 'password123');

    if ($nim === '' || $name === '' || $email === '' || !in_array($role, $allowedRoles, true)) {
        send_error('NIM/ID, Nama Lengkap, Email, dan Role wajib diisi dengan benar.', 422);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        send_error('Format email tidak valid.', 422);
    }

    $dup = $pdo->prepare('SELECT `id_user` FROM `users` WHERE LOWER(`email`) = LOWER(?) OR LOWER(COALESCE(`kode_identitas`, \'\')) = LOWER(?) LIMIT 1');
    $dup->execute([$email, $nim]);
    if ($dup->fetchColumn()) {
        send_error("User dengan ID/NIM $nim atau Email $email sudah terdaftar.", 409);
    }

    $id = 'u-' . $role . '-' . time() . '-' . random_int(100, 999);
    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
    $roleId = get_role_id($pdo, $role);
    $activePeriode = get_active_periode($pdo);

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare("
            INSERT INTO `users` (`id_user`, `id_role`, `kode_identitas`, `nama_lengkap`, `email`, `password`, `no_telp`, `is_active`)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1)
        ");
        $stmt->execute([$id, $roleId, $nim, $name, $email, $hashedPassword, $phone]);

        if ($role === 'mahasiswa') {
            $regId = 'reg-' . time() . '-' . random_int(100, 999);
            $suffix = str_pad(substr($nim, -4), 4, '0', STR_PAD_LEFT);
            $regNumber = 'OCEP/2026/B1/' . $suffix;
            $insReg = $pdo->prepare("
                INSERT INTO `pendaftaran_mhs` (
                    `id_pendaftaran`, `id_user`, `id_periode`, `no_registrasi`, `nim`, `nama_dosen_pa`,
                    `status_pengajuan`, `sumber_pendaftaran`, `diinput_oleh`,
                    `status_verif_admin`, `status_seleksi_prodi`, `tgl_daftar`
                ) VALUES (?, ?, ?, ?, ?, '-', 'diajukan', 'mandiri', ?, 'valid', 'menunggu', ?)
            ");
            $insReg->execute([$regId, $id, $activePeriode['id_periode'], $regNumber, $nim, $me['id'], date('Y-m-d')]);
        }

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        send_error('Gagal menambahkan pengguna baru: ' . $e->getMessage(), 500);
    }

    send_json([
        'ok' => true,
        'message' => "User baru \"$name\" ($role) berhasil ditambahkan.",
        'data' => data_for_user($pdo, $me),
    ], 201);
}

if ($action === 'toggle_active') {
    $userId = trim((string) ($body['userId'] ?? ''));
    $isActive = isset($body['isActive']) ? (bool) $body['isActive'] : true;

    if ($userId === '') {
        send_error('ID pengguna wajib diisi.', 422);
    }
    if ($userId === $me['id'] && !$isActive) {
        send_error('Anda tidak dapat menonaktifkan akun Koordinator yang sedang Anda gunakan.', 422);
    }

    $upd = $pdo->prepare('UPDATE `users` SET `is_active` = ? WHERE `id_user` = ?');
    $upd->execute([$isActive ? 1 : 0, $userId]);

    send_json([
        'ok' => true,
        'message' => 'Status aktif akun pengguna berhasil diperbarui.',
        'data' => data_for_user($pdo, $me),
    ]);
}

send_error('Action tidak dikenali pada endpoint users.', 400);
