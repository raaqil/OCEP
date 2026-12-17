<?php

if ($action === 'assign_kaprodi') {
    $me = require_roles($pdo, ['koordinator']);
    $id = (string) ($body['registrationId'] ?? '');
    $kaprodi = (string) ($body['kaprodiId'] ?? '');
    assert_staff_role($pdo, $kaprodi, 'kaprodi');
    if (!scalar_query($pdo, 'SELECT 1 FROM pendaftaran_mhs WHERE id_pendaftaran=?', [$id])) send_error('Pendaftaran tidak ditemukan.', 404);
    $pdo->prepare('UPDATE pendaftaran_mhs SET id_kaprodi_penanggung_jawab=? WHERE id_pendaftaran=?')->execute([$kaprodi, $id]);
    send_json(['ok' => true, 'message' => 'Penanggung jawab seleksi ditetapkan.', 'data' => data_for_user($pdo, $me)]);
}

if (in_array($action, ['submit_registration', 'update_document'], true)) {
    $me = require_roles($pdo, ['mahasiswa']);
    $pdo->beginTransaction();
    // Serializes draft creation across periods and preserves a stable student NIM.
    $lock = $pdo->prepare('SELECT id_user,kode_identitas FROM users WHERE id_user=? FOR UPDATE');
    $lock->execute([$me['id']]);
    $identity = $lock->fetch();
    $stmt = $pdo->prepare('SELECT * FROM pendaftaran_mhs WHERE id_user=? AND id_periode=? FOR UPDATE');
    $stmt->execute([$me['id'], $defaultPeriodeId]);
    $reg = $stmt->fetch();
    if ($reg) assert_registration_editable($pdo, $reg);
    $period = $pdo->prepare('SELECT * FROM periode_ocep WHERE id_periode=?');
    $period->execute([$defaultPeriodeId]);
    $p = $period->fetch();
    if (!$p) send_error('Periode tidak ditemukan.', 404);
    $today = date('Y-m-d');
    // An explicit revision remains editable after the original registration window.
    if ((!$reg || $reg['status_verif_admin'] !== 'revisi') && ($p['status_periode'] !== 'pendaftaran' || $today < $p['tanggal_buka_pendaftaran'] || $today > $p['tanggal_tutup_pendaftaran'])) send_error('Pendaftaran pada periode ini belum dibuka atau sudah ditutup.', 422);
    if ($action === 'submit_registration') {
        $nim = trim((string) ($body['nim'] ?? $reg['nim'] ?? ''));
        $pa = trim((string) ($body['dosenPa'] ?? $reg['nama_dosen_pa'] ?? ''));
        $status = $body['statusPengajuan'] ?? 'draft';
        if (!preg_match('/^[0-9]{5,20}$/', $nim) || $pa === '' || mb_strlen($pa) > 140 || !in_array($status, ['draft', 'diajukan'], true)) send_error('Isi NIM, nama dosen PA, dan status pengajuan dengan benar.', 422);
        $previousNim = scalar_query($pdo, 'SELECT nim FROM pendaftaran_mhs WHERE id_user=? LIMIT 1', [$me['id']]);
        if ($previousNim && $previousNim !== $nim) send_error('NIM harus sama dengan riwayat pendaftaran sebelumnya.', 422);
        if (scalar_query($pdo, 'SELECT 1 FROM users WHERE kode_identitas=? AND id_user<>?', [$nim, $me['id']]) || scalar_query($pdo, 'SELECT 1 FROM pendaftaran_mhs WHERE nim=? AND id_user<>?', [$nim, $me['id']])) send_error('NIM sudah digunakan oleh akun lain.', 409);
        if ($status === 'diajukan') {
            if (!$reg) send_error('Simpan draft dan unggah semua dokumen sebelum mengajukan.', 422);
            foreach (['ktm' => 'file_ktm', 'jadwal' => 'file_jadwal', 'komitmen' => 'file_komitmen'] as $folder => $col) {
                if (empty($reg[$col]) || !is_file(dirname(__DIR__) . '/uploads/' . $folder . '/' . basename($reg[$col]))) send_error('KTM, jadwal kuliah, dan surat komitmen bertanda tangan wajib diunggah.', 422);
            }
            if (!$reg['id_template_komitmen']) send_error('Pilih template surat komitmen yang digunakan.', 422);
        }
        if (!$reg) {
            $id = new_id('reg');
            $pdo->prepare('INSERT INTO pendaftaran_mhs (id_pendaftaran,id_user,id_periode,no_registrasi,nim,nama_dosen_pa,status_pengajuan,sumber_pendaftaran,diinput_oleh,tgl_daftar) VALUES (?,?,?,?,?,?,?,\'mandiri\',?,?)')->execute([$id, $me['id'], $defaultPeriodeId, 'OCEP/' . date('Y') . '/' . strtoupper(bin2hex(random_bytes(5))), $nim, $pa, 'draft', $me['id'], $today]);
        } else {
            $pdo->prepare('UPDATE pendaftaran_mhs SET nim=?,nama_dosen_pa=?,status_pengajuan=?,status_verif_admin=\'menunggu\',tgl_pengajuan=?,pernyataan_komitmen=? WHERE id_pendaftaran=?')->execute([$nim, $pa, $status, $status === 'diajukan' ? date('Y-m-d H:i:s') : null, trim((string) ($body['statement'] ?? '')), $reg['id_pendaftaran']]);
        }
        $pdo->prepare('UPDATE users SET kode_identitas=? WHERE id_user=?')->execute([$nim, $me['id']]);
    } else {
        if (!$reg) send_error('Simpan draft sebelum mengunggah dokumen.', 422);
        $type = $body['docType'] ?? '';
        $columns = ['ktm' => 'file_ktm', 'jadwal' => 'file_jadwal', 'komitmen' => 'file_komitmen'];
        if (!isset($columns[$type])) send_error('Jenis dokumen tidak valid.', 422);
        $file = (string) ($body['document']['name'] ?? '');
        assert_upload_owned($type, $file, $me['id']);
        $col = $columns[$type];
        $pdo->prepare("UPDATE pendaftaran_mhs SET `$col`=? WHERE id_pendaftaran=?")->execute([$file, $reg['id_pendaftaran']]);
        if ($type === 'komitmen') {
            $tpl = $body['document']['templateId'] ?? '';
            if (!scalar_query($pdo, 'SELECT 1 FROM dokumen_template WHERE id_template=? AND is_active=1', [$tpl])) send_error('Pilih template komitmen yang aktif.', 422);
            $pdo->prepare('UPDATE pendaftaran_mhs SET id_template_komitmen=? WHERE id_pendaftaran=?')->execute([$tpl, $reg['id_pendaftaran']]);
        }
    }
    $pdo->commit();
    $_SESSION['period_id'] = $defaultPeriodeId;
    $me = session_user($pdo);
    send_json(['ok' => true, 'message' => 'Pendaftaran berhasil disimpan.', 'user' => $me, 'data' => data_for_user($pdo, $me)]);
}

if ($action === 'add_candidate') {
    $me = require_roles($pdo, ['kaprodi']);
    [$name, $email, $phone, $password] = validate_account($body);
    validate_student_email($email);
    $nim = trim((string) ($body['nim'] ?? ''));
    $pa = trim((string) ($body['dosenPa'] ?? ''));
    if (!preg_match('/^[0-9]{5,20}$/', $nim) || $pa === '') send_error('NIM dan dosen PA wajib diisi.', 422);
    if (scalar_query($pdo, 'SELECT 1 FROM users WHERE email=? OR kode_identitas=?', [$email, $nim])) send_error('Akun sudah ada. Hubungi Koordinator untuk penugasan calon existing.', 409);
    $p = $pdo->prepare('SELECT * FROM periode_ocep WHERE id_periode=?');
    $p->execute([$defaultPeriodeId]);
    $period = $p->fetch();
    if (!$period || $period['status_periode'] !== 'pendaftaran' || date('Y-m-d') < $period['tanggal_buka_pendaftaran'] || date('Y-m-d') > $period['tanggal_tutup_pendaftaran']) send_error('Periode tidak sedang membuka pendaftaran.', 422);
    $pdo->beginTransaction();
    $id = new_id('u');
    $pdo->prepare('INSERT INTO users (id_user,id_role,kode_identitas,nama_lengkap,email,password,no_telp) VALUES (?,?,?,?,?,?,?)')->execute([$id, get_role_id($pdo, 'mahasiswa'), $nim, $name, $email, password_hash($password, PASSWORD_DEFAULT), $phone]);
    $pdo->prepare("INSERT INTO pendaftaran_mhs (id_pendaftaran,id_user,id_periode,no_registrasi,nim,nama_dosen_pa,status_pengajuan,sumber_pendaftaran,diinput_oleh,tgl_daftar) VALUES (?,?,?,?,?,?,'draft','diinput_kaprodi',?,?)")->execute([new_id('reg'), $id, $defaultPeriodeId, 'OCEP/' . date('Y') . '/' . strtoupper(bin2hex(random_bytes(5))), $nim, $pa, $me['id'], date('Y-m-d')]);
    $pdo->commit();
    send_json(['ok' => true, 'message' => 'Calon disimpan sebagai draft. Mahasiswa melengkapi berkas dan mengajukan sebelum verifikasi Koordinator.', 'data' => data_for_user($pdo, $me)], 201);
}

if ($action === 'update_profile') {
    $me = require_auth($pdo);
    $name = trim((string) ($body['name'] ?? ''));
    $phone = trim((string) ($body['phone'] ?? ''));
    if ($name === '' || mb_strlen($name) > 140 || !preg_match('/^\+?[0-9][0-9 ()-]{7,23}$/', $phone)) send_error('Nama dan nomor telepon tidak valid.', 422);
    $pdo->prepare('UPDATE users SET nama_lengkap=?,no_telp=? WHERE id_user=?')->execute([$name, $phone, $me['id']]);
    $me = session_user($pdo);
    send_json(['ok' => true, 'message' => 'Profil berhasil diperbarui.', 'user' => $me, 'data' => data_for_user($pdo, $me)]);
}
