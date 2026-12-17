<?php

if (in_array($action, ['attendance_mark', 'attendance_import'], true)) {
    $me = require_roles($pdo, ['mentor', 'koordinator']);
    $classId = (string) ($body['classId'] ?? '');
    $meetingId = (string) ($body['meetingId'] ?? '');
    $stmt = $pdo->prepare('SELECT * FROM pertemuan WHERE id_pertemuan=? AND id_kelas=?');
    $stmt->execute([$meetingId, $classId]);
    $meeting = $stmt->fetch();
    if (!$meeting) send_error('Pilih kelas dan pertemuan yang valid.', 422);
    assert_mentor_owns_class($pdo, $me, $classId);
    $rows = $action === 'attendance_mark' ? [$body] : ($body['rows'] ?? []);
    if (!is_array($rows) || !$rows || count($rows) > 5000) send_error('Jumlah baris harus 1–5000.', 422);
    $pdo->beginTransaction();
    scalar_query($pdo, 'SELECT id_pertemuan FROM pertemuan WHERE id_pertemuan=? FOR UPDATE', [$meetingId]);
    $participants = $pdo->prepare('SELECT pk.id_peserta,pm.nim,pm.id_user FROM peserta_kelas pk JOIN pendaftaran_mhs pm ON pm.id_pendaftaran=pk.id_pendaftaran WHERE pk.id_kelas=?');
    $participants->execute([$classId]);
    $byNim = [];
    $byUser = [];
    foreach ($participants->fetchAll() as $p) { $byNim[$p['nim']] = $p; $byUser[$p['id_user']] = $p; }
    $valid = [];
    $errors = [];
    $seen = [];
    $overwrites = 0;
    foreach ($rows as $i => $row) {
        $p = isset($row['nim']) ? ($byNim[trim((string) $row['nim'])] ?? null) : ($byUser[$row['studentId'] ?? ''] ?? null);
        $status = strtolower(trim((string) ($row['status'] ?? '')));
        $line = $i + 2;
        if (!$p || !in_array($status, ['hadir', 'izin', 'sakit', 'alpa'], true)) { $errors[] = "Baris $line: NIM bukan peserta kelas atau status tidak valid."; continue; }
        if (isset($seen[$p['id_peserta']])) { $errors[] = "Baris $line: peserta duplikat."; continue; }
        $seen[$p['id_peserta']] = true;
        $existing = scalar_query($pdo, 'SELECT id_absensi FROM absensi WHERE id_pertemuan=? AND id_peserta=?', [$meetingId, $p['id_peserta']]);
        if ($existing) $overwrites++;
        $valid[] = ['nim' => $p['nim'], 'participantId' => $p['id_peserta'], 'status' => $status, 'note' => mb_substr((string) ($row['note'] ?? ''), 0, 4000), 'existing' => $existing ?: null];
    }
    if (!empty($body['preview'])) {
        $pdo->rollBack();
        send_json(['ok' => true, 'preview' => $valid, 'errors' => $errors, 'overwriteCount' => $overwrites, 'validCount' => count($valid), 'failedCount' => count($errors)]);
    }
    if ($errors) send_error('Impor dibatalkan: ' . implode(' ', array_slice($errors, 0, 8)), 422);
    if ($action === 'attendance_import' && $overwrites && empty($body['confirmOverwrite'])) send_error('Konfirmasi diperlukan untuk memperbarui absensi existing.', 409);
    $save = $pdo->prepare('INSERT INTO absensi (id_absensi,id_pertemuan,id_peserta,status_kehadiran,waktu_absen,diinput_oleh,catatan_evaluasi) VALUES (?,?,?,?,NOW(),?,?) ON DUPLICATE KEY UPDATE status_kehadiran=VALUES(status_kehadiran),waktu_absen=NOW(),diinput_oleh=VALUES(diinput_oleh),catatan_evaluasi=VALUES(catatan_evaluasi)');
    foreach ($valid as $r) $save->execute([new_id('abs'), $meetingId, $r['participantId'], $r['status'], $me['id'], $r['note']]);
    $pdo->commit();
    send_json(['ok' => true, 'message' => count($valid) . ' baris absensi tersimpan.', 'importedCount' => count($valid), 'failedCount' => 0, 'data' => data_for_user($pdo, $me)]);
}
