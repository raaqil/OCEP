<?php
require_once __DIR__ . '/_bootstrap.php';
$pdo = get_pdo();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET') {
    $me = session_user($pdo);
    send_json(['ok' => true, 'authenticated' => (bool) $me, 'user' => $me, 'data' => $me ? data_for_user($pdo, $me) : null]);
}
if ($method !== 'POST') send_error('Metode HTTP tidak diizinkan.', 405);
require_csrf_header();
$body = read_json_body();
$action = $body['action'] ?? '';
$ip = $_SERVER['REMOTE_ADDR'] ?? '';
if ($action === 'login') {
    $email = strtolower(trim((string) ($body['identifier'] ?? $body['email'] ?? '')));
    $password = (string) ($body['password'] ?? '');
    $pdo->prepare('DELETE FROM login_attempts WHERE attempted_at < ?')->execute([time() - 300]);
    if ((int) scalar_query($pdo, 'SELECT COUNT(*) FROM login_attempts WHERE ip_address=?', [$ip]) >= 12) send_error('Terlalu banyak percobaan. Coba lagi dalam 5 menit.', 429);
    $stmt = $pdo->prepare('SELECT u.* FROM users u WHERE email=? LIMIT 1');
    $stmt->execute([$email]);
    $row = $stmt->fetch();
    $valid = password_verify($password, $row['password'] ?? '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');
    if (!$row || !$valid || !(int) $row['is_active']) {
        $pdo->prepare('INSERT INTO login_attempts (ip_address,identifier,attempted_at) VALUES (?,?,?)')->execute([$ip, substr($email, 0, 140), time()]);
        send_error('Email atau password salah, atau akun tidak aktif.', 401);
    }
    if (password_needs_rehash($row['password'], PASSWORD_DEFAULT)) $pdo->prepare('UPDATE users SET password=? WHERE id_user=?')->execute([password_hash($password, PASSWORD_DEFAULT), $row['id_user']]);
    $pdo->prepare('DELETE FROM login_attempts WHERE ip_address=?')->execute([$ip]);
    session_regenerate_id(true);
    $_SESSION = ['user_id' => $row['id_user']];
    $me = session_user($pdo);
    send_json(['ok' => true, 'user' => $me, 'data' => data_for_user($pdo, $me)]);
}
if ($action === 'logout') {
    $_SESSION = [];
    $params = session_get_cookie_params();
    setcookie(session_name(), '', ['expires' => time()-3600, 'path' => $params['path'], 'secure' => $params['secure'], 'httponly' => true, 'samesite' => 'Lax']);
    session_destroy();
    send_json(['ok' => true]);
}
if ($action === 'register') {
    [$name, $email, $phone, $password] = validate_account($body);
    validate_student_email($email);
    if ($password !== ($body['passwordConfirmation'] ?? '')) send_error('Konfirmasi password tidak sesuai.', 422);
    if (isset($body['role']) && $body['role'] !== 'mahasiswa') send_error('Registrasi publik hanya tersedia untuk mahasiswa.', 403);
    if (scalar_query($pdo, 'SELECT 1 FROM users WHERE email=?', [$email])) send_error('Email sudah terdaftar. Silakan masuk.', 409);
    $stmt = $pdo->prepare('INSERT INTO users (id_user,id_role,nama_lengkap,email,password,no_telp) VALUES (?,?,?,?,?,?)');
    $stmt->execute([new_id('u'), get_role_id($pdo, 'mahasiswa'), $name, $email, password_hash($password, PASSWORD_DEFAULT), $phone]);
    send_json(['ok' => true, 'message' => 'Akun berhasil dibuat. Silakan masuk untuk mendaftar program.'], 201);
}
send_error('Tindakan tidak dikenali.', 404);
