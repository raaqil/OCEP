<?php
require_once __DIR__ . '/_bootstrap.php';
$pdo = get_pdo();
$me = require_roles($pdo, ['koordinator']);
require_csrf_header();
if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['POST', 'PUT'], true)) send_error('Metode HTTP tidak diizinkan.', 405);
$body = read_json_body();
$action = $body['action'] ?? '';
$roles = ['koordinator', 'kaprodi', 'mentor', 'mahasiswa'];
if ($action === 'create') {
    [$name, $email, $phone, $password] = validate_account($body);
    $role = $body['role'] ?? '';
    if (!in_array($role, $roles, true)) send_error('Role tidak valid.', 422);
    if ($role === 'mahasiswa') validate_student_email($email);
    if (scalar_query($pdo, 'SELECT 1 FROM users WHERE email=?', [$email])) send_error('Email sudah digunakan.', 409);
    $pdo->prepare('INSERT INTO users (id_user,id_role,nama_lengkap,email,no_telp,password) VALUES (?,?,?,?,?,?)')->execute([new_id('u'), get_role_id($pdo, $role), $name, $email, $phone, password_hash($password, PASSWORD_DEFAULT)]);
    send_json(['ok' => true, 'message' => 'Akun berhasil dibuat.', 'data' => data_for_user($pdo, $me)], 201);
}
if (in_array($action, ['change_role', 'toggle_active'], true)) {
    $id = (string) ($body['userId'] ?? '');
    $pdo->beginTransaction();
    // All coordinator mutations use the same lock order, including concurrent demotions.
    $active = $pdo->query("SELECT u.id_user FROM users u JOIN roles r ON r.id_role=u.id_role WHERE r.role_name='koordinator' AND u.is_active=1 ORDER BY u.id_user FOR UPDATE")->fetchAll(PDO::FETCH_COLUMN);
    $stmt = $pdo->prepare('SELECT u.*,r.role_name FROM users u JOIN roles r ON r.id_role=u.id_role WHERE u.id_user=? FOR UPDATE');
    $stmt->execute([$id]);
    $target = $stmt->fetch();
    if (!$target) send_error('Pengguna tidak ditemukan.', 404);
    $role = $body['role'] ?? $target['role_name'];
    $enabled = $action === 'toggle_active' ? (bool) ($body['isActive'] ?? false) : (bool) $target['is_active'];
    if (!in_array($role, $roles, true)) send_error('Role tidak valid.', 422);
    if (in_array($id, $active, true) && count($active) === 1 && (!$enabled || $role !== 'koordinator')) send_error('Setidaknya satu Koordinator aktif harus tetap tersedia.', 422);
    if ($action === 'change_role') {
        if ($target['role_name'] !== $role && (scalar_query($pdo, 'SELECT 1 FROM kelas WHERE id_mentor=?', [$id]) || scalar_query($pdo, 'SELECT 1 FROM pendaftaran_mhs WHERE id_user=?', [$id]))) send_error('Pengguna memiliki penugasan atau histori mahasiswa. Selesaikan pengalihan tugas sebelum mengubah role.', 422);
        $pdo->prepare('UPDATE users SET id_role=? WHERE id_user=?')->execute([get_role_id($pdo, $role), $id]);
        if ($role !== $target['role_name']) $pdo->prepare('INSERT INTO log_perubahan_role (id_user_target,role_lama,role_baru,diubah_oleh) VALUES (?,?,?,?)')->execute([$id, get_role_id($pdo, $target['role_name']), get_role_id($pdo, $role), $me['id']]);
    } else {
        $pdo->prepare('UPDATE users SET is_active=? WHERE id_user=?')->execute([(int) $enabled, $id]);
    }
    $pdo->commit();
    $me = session_user($pdo);
    send_json(['ok' => true, 'message' => 'Pengguna berhasil diperbarui.', 'user' => $me, 'data' => $me ? data_for_user($pdo, $me) : null]);
}
send_error('Tindakan tidak dikenali.', 404);
