<?php
if (PHP_SAPI !== 'cli') exit(1);
require __DIR__ . '/../api/_bootstrap.php';
$pdo = get_pdo();
$action = $argv[1] ?? '';
if (!in_array($action, ['create', 'set-password'], true)) {
    fwrite(STDERR, "Usage: php scripts/account.php create|set-password\n");
    exit(1);
}
$email = trim(readline('Email: '));
$password = readline('Password baru (10-72 karakter, huruf dan angka): ');
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password)<10 || strlen($password)>72 || !preg_match('/[A-Za-z]/',$password) || !preg_match('/[0-9]/',$password)) {
    fwrite(STDERR, "Email atau password tidak valid.\n"); exit(1);
}
if ($action === 'set-password') {
    if (!scalar_query($pdo, 'SELECT 1 FROM users WHERE email=?',[$email])) { fwrite(STDERR,"Akun tidak ditemukan.\n");exit(1); }
    $pdo->prepare('UPDATE users SET password=? WHERE email=?')->execute([password_hash($password,PASSWORD_DEFAULT),$email]);
} else {
    $role = trim(readline('Role (koordinator/kaprodi/mentor/mahasiswa): '));
    $name = trim(readline('Nama lengkap: '));
    if (!in_array($role,['koordinator','kaprodi','mentor','mahasiswa'],true) || $name==='') exit(1);
    foreach (['koordinator','mentor','mahasiswa','kaprodi'] as $businessRole) $pdo->prepare('INSERT IGNORE INTO roles (role_name) VALUES (?)')->execute([$businessRole]);
    $pdo->prepare('INSERT INTO users (id_user,id_role,nama_lengkap,email,password) VALUES (?,?,?,?,?)')->execute([new_id('u'),get_role_id($pdo,$role),$name,$email,password_hash($password,PASSWORD_DEFAULT)]);
}
echo "Akun berhasil diperbarui.\n";
