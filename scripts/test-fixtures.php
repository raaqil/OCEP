<?php
if (PHP_SAPI !== 'cli' || !preg_match('/^ocep_test_[a-f0-9]+$/', getenv('OCEP_DB_NAME') ?: '')) exit(1);
require __DIR__ . '/../api/_bootstrap.php';
$pdo = get_pdo();
foreach (['koordinator', 'mentor', 'mahasiswa', 'kaprodi'] as $i => $role) {
    $pdo->prepare('INSERT INTO roles (id_role,role_name) VALUES (?,?)')->execute([$i+1,$role]);
}
foreach (['koordinator', 'kaprodi', 'mentor', 'mentor2', 'kaprodi2'] as $role) {
    $actual = rtrim($role, '2');
    $pdo->prepare('INSERT INTO users (id_user,id_role,nama_lengkap,email,no_telp,password) VALUES (?,?,?,?,?,?)')->execute(['test-' . $role, get_role_id($pdo, $actual), 'Pengujian ' . $role, $role . '@budiluhur.ac.id', '081234567890', password_hash(getenv('OCEP_TEST_PASSWORD'), PASSWORD_DEFAULT)]);
}
echo "Test fixtures ready\n";
