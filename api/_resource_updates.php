<?php

if ($action === 'group_update') {
    $me = require_roles($pdo, ['mentor', 'koordinator']);
    $id = (string) ($body['groupId'] ?? '');
    $pdo->beginTransaction();
    $stmt = $pdo->prepare('SELECT * FROM kelompok_diskusi WHERE id_kelompok=? FOR UPDATE');
    $stmt->execute([$id]);
    $g = $stmt->fetch();
    if (!$g) send_error('Kelompok tidak ditemukan.', 404);
    assert_mentor_owns_class($pdo, $me, $g['id_kelas']);
    if (($body['classId'] ?? $g['id_kelas']) !== $g['id_kelas']) send_error('Kelompok tidak dapat dipindahkan ke kelas lain.', 422);
    $quota = (int) ($body['quota'] ?? 0);
    $name = trim((string) ($body['name'] ?? ''));
    if ($name === '' || $quota < 1 || $quota > 100 || $quota < (int) scalar_query($pdo, 'SELECT COUNT(*) FROM peserta_kelas WHERE id_kelompok=?', [$id])) send_error('Nama atau kuota kelompok tidak valid.', 422);
    $mentor = $g['id_mentor'];
    if ($me['role'] === 'koordinator' && array_key_exists('mentorId', $body)) {
        $mentor = $body['mentorId'] ?: null;
        if ($mentor) assert_staff_role($pdo, $mentor, 'mentor');
    }
    $link = trim((string) ($body['waLink'] ?? ''));
    validate_link($link);
    $pdo->prepare('UPDATE kelompok_diskusi SET nama_kelompok=?,kuota_kelompok=?,id_mentor=?,link_wa_kelompok=?,topik_bahasan=?,fasilitator=? WHERE id_kelompok=?')->execute([$name,$quota,$mentor,$link,$body['topic'] ?? '',$body['facilitator'] ?? '',$id]);
    $pdo->commit();
    send_json(['ok'=>true,'message'=>'Kelompok diperbarui.','data'=>data_for_user($pdo,$me)]);
}

if (in_array($action, ['material_update','template_update'], true)) {
    $me = require_roles($pdo, ['koordinator']);
    $template = $action === 'template_update';
    $table = $template ? 'dokumen_template' : 'materi';
    $idCol = $template ? 'id_template' : 'id_materi';
    $id = (string) ($body['id'] ?? '');
    $stmt = $pdo->prepare("SELECT * FROM `$table` WHERE `$idCol`=?");
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) send_error('Data tidak ditemukan.',404);
    $title = trim((string) ($body['title'] ?? ''));
    if ($title === '') send_error('Judul wajib diisi.',422);
    $file = trim((string) ($body['fileName'] ?? ''));
    if ($file !== '') assert_upload_owned($template ? 'template' : 'materi',$file,$me['id']);
    else $file = $row['file_path'];
    if ($template) $pdo->prepare('UPDATE dokumen_template SET judul_dokumen=?,jenis_dokumen=?,deskripsi=?,versi=?,file_path=? WHERE id_template=?')->execute([$title,$body['category'] ?? '',$body['description'] ?? '',$body['version'] ?? '',$file,$id]);
    else $pdo->prepare('UPDATE materi SET judul_materi=?,id_kelas=?,kategori_topik=?,deskripsi=?,file_path=?,tipe_file=? WHERE id_materi=?')->execute([$title,$body['classId'] ?? $row['id_kelas'],$body['category'] ?? '',$body['description'] ?? '',$file,$body['fileType'] ?? $row['tipe_file'],$id]);
    send_json(['ok'=>true,'message'=>'Dokumen diperbarui.','data'=>data_for_user($pdo,$me)]);
}

if ($action === 'announcement_update') {
    $me = require_roles($pdo,['koordinator']);
    $id = (string) ($body['id'] ?? '');
    if (!scalar_query($pdo,'SELECT 1 FROM pengumuman WHERE id_pengumuman=?',[$id])) send_error('Pengumuman tidak ditemukan.',404);
    $class = ($body['classId'] ?? '') ?: null;
    $period = ($body['periodId'] ?? '') ?: null;
    if ($class) {
        $cp = scalar_query($pdo,'SELECT id_periode FROM kelas WHERE id_kelas=?',[$class]);
        if (!$cp || ($period && $period !== $cp)) send_error('Periode dan kelas tidak sesuai.',422);
        $period = $cp;
    }
    $title = trim((string) ($body['title'] ?? ''));
    $link = trim((string) ($body['zoomLink'] ?? ''));
    if ($title === '') send_error('Judul wajib diisi.',422);
    validate_link($link);
    $pdo->prepare('UPDATE pengumuman SET judul=?,isi_konten=?,id_periode=?,id_kelas=?,link_zoom_umum=?,jadwal_tampil=?,meeting_id=?,passcode=? WHERE id_pengumuman=?')->execute([$title,$body['note'] ?? '',$period,$class,$link,$body['date'] ?? '',$body['meetingId'] ?? '',$body['passcode'] ?? '',$id]);
    send_json(['ok'=>true,'message'=>'Pengumuman diperbarui.','data'=>data_for_user($pdo,$me)]);
}
