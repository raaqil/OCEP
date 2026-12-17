<?php

function scalar_query(PDO $pdo, string $sql, array $params = [])
{
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchColumn();
}

function new_id(string $prefix): string
{
    return $prefix . '-' . bin2hex(random_bytes(12));
}

function validate_account(array $body): array
{
    $name = trim((string) ($body['name'] ?? ''));
    $email = strtolower(trim((string) ($body['email'] ?? '')));
    $phone = trim((string) ($body['phone'] ?? ''));
    $password = (string) ($body['password'] ?? '');
    if ($name === '' || mb_strlen($name) > 140 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 140) {
        send_error('Nama lengkap dan email yang valid wajib diisi.', 422);
    }
    if (!preg_match('/^\+?[0-9][0-9 ()-]{7,23}$/', $phone)) {
        send_error('Nomor telepon harus berisi 8–24 digit, dengan kode negara bila diperlukan.', 422);
    }
    if (strlen($password) < 10 || strlen($password) > 72 || !preg_match('/[A-Za-z]/', $password) || !preg_match('/[0-9]/', $password)) {
        send_error('Password harus 10–72 karakter dan mengandung huruf serta angka.', 422);
    }
    return [$name, $email, $phone, $password];
}

function validate_student_email(string $email): void
{
    $domains = array_filter(array_map('trim', explode(',', getenv('OCEP_STUDENT_EMAIL_DOMAINS') ?: 'budiluhur.ac.id')));
    if ($domains && !in_array(strtolower(substr(strrchr($email, '@'), 1)), array_map('strtolower', $domains), true)) {
        send_error('Gunakan domain email kampus yang diizinkan pengelola.', 422);
    }
}

function assert_candidate_scope(PDO $pdo, array $me, string $userId, string $periodId): void
{
    if ($me['role'] === 'kaprodi' && !scalar_query($pdo, 'SELECT 1 FROM pendaftaran_mhs WHERE id_user=? AND id_periode=? AND COALESCE(id_kaprodi_penanggung_jawab,diinput_oleh)=?', [$userId, $periodId, $me['id']])) {
        send_error('Data mahasiswa berada di luar lingkup penugasan Anda.', 403);
    }
}

function assert_staff_role(PDO $pdo, string $id, string $role): void
{
    if (!scalar_query($pdo, 'SELECT 1 FROM users u JOIN roles r ON r.id_role=u.id_role WHERE u.id_user=? AND u.is_active=1 AND r.role_name=?', [$id, $role])) {
        send_error('Pengguna yang dipilih harus aktif dan memiliki peran ' . $role . '.', 422);
    }
}

function assert_registration_editable(PDO $pdo, array $reg): void
{
    if (scalar_query($pdo, 'SELECT 1 FROM peserta_kelas WHERE id_pendaftaran=?', [$reg['id_pendaftaran']]) || !in_array($reg['status_verif_admin'], ['menunggu', 'revisi'], true) || $reg['status_seleksi_prodi'] !== 'menunggu' || ($reg['status_pengajuan'] === 'diajukan' && $reg['status_verif_admin'] !== 'revisi')) {
        send_error('Pendaftaran sudah diproses. Perubahan hanya tersedia pada draft atau permintaan revisi.', 422);
    }
}

function assert_upload_owned(string $folder, string $file, string $userId): void
{
    if ($file === '' || basename($file) !== $file || !is_file(dirname(__DIR__) . '/uploads/' . $folder . '/' . $file) || !is_file(dirname(__DIR__) . '/uploads/' . $folder . '/.owners/' . $file) || trim(file_get_contents(dirname(__DIR__) . '/uploads/' . $folder . '/.owners/' . $file)) !== $userId) {
        send_error('Unggah berkas yang valid melalui akun Anda terlebih dahulu.', 422);
    }
}

function validate_period_dates(string $open, string $close, string $start, string $end): void
{
    foreach ([$open, $close, $start, $end] as $date) {
        $d = DateTimeImmutable::createFromFormat('!Y-m-d', $date);
        if (!$d || $d->format('Y-m-d') !== $date) send_error('Tanggal periode tidak valid.', 422);
    }
    if ($open > $close || $close > $start || $start > $end) send_error('Urutan tanggal pendaftaran dan pembelajaran tidak valid.', 422);
}

function validate_link(string $url): void
{
    if ($url !== '' && (!filter_var($url, FILTER_VALIDATE_URL) || !in_array(strtolower(parse_url($url, PHP_URL_SCHEME) ?: ''), ['https', 'http'], true))) {
        send_error('Tautan harus berupa URL HTTP atau HTTPS yang valid.', 422);
    }
}
