<?php
require_once __DIR__ . '/_bootstrap.php';
require_once __DIR__ . '/_xlsx.php';

$pdo = get_pdo();
$method = $_SERVER['REQUEST_METHOD'] ?? 'POST';

// Endpoint GET khusus: Unduh Rekap / Template Absensi Excel (.xlsx)
if ($method === 'GET' && ($_GET['action'] ?? '') === 'export_xlsx') {
    $me = require_roles($pdo, ['mentor', 'koordinator']);
    $filterClass = trim((string) ($_GET['classId'] ?? 'all'));
    $sessionStr = trim((string) ($_GET['session'] ?? 'Pertemuan 1'));
    $dateStr = trim((string) ($_GET['date'] ?? date('Y-m-d')));

    $pertemuanKe = 1;
    if (preg_match('/(\d+)/', $sessionStr, $m)) {
        $pertemuanKe = max(1, (int) $m[1]);
    }

    $sql = "
        SELECT
            pm.`nim`,
            u.`nama_lengkap`,
            k.`id_kelas`,
            k.`nama_kelas`,
            COALESCE(g.`nama_kelompok`, 'Belum Ada Kelompok') AS `nama_kelompok`,
            pk.`id_peserta`,
            pr.`tanggal_pertemuan`,
            ab.`status_kehadiran`,
            ab.`catatan_evaluasi`
        FROM `peserta_kelas` pk
        INNER JOIN `pendaftaran_mhs` pm ON pm.`id_pendaftaran` = pk.`id_pendaftaran`
        INNER JOIN `users` u ON u.`id_user` = pm.`id_user`
        INNER JOIN `kelas` k ON k.`id_kelas` = pk.`id_kelas`
        LEFT JOIN `kelompok_diskusi` g ON g.`id_kelompok` = pk.`id_kelompok`
        LEFT JOIN `pertemuan` pr ON pr.`id_kelas` = pk.`id_kelas` AND pr.`pertemuan_ke` = :pke
        LEFT JOIN `absensi` ab ON ab.`id_pertemuan` = pr.`id_pertemuan` AND ab.`id_peserta` = pk.`id_peserta`
    ";
    $params = [':pke' => $pertemuanKe];
    $whereClauses = [];
    if ($filterClass !== '' && $filterClass !== 'all') {
        assert_mentor_owns_class($pdo, $me, $filterClass);
        $whereClauses[] = "pk.`id_kelas` = :cid";
        $params[':cid'] = $filterClass;
    } elseif ($me['role'] === 'mentor') {
        $whereClauses[] = "k.`id_mentor` = :mid";
        $params[':mid'] = $me['id'];
    }
    if (!empty($whereClauses)) {
        $sql .= ' WHERE ' . implode(' AND ', $whereClauses);
    }
    $sql .= " ORDER BY k.`id_kelas` ASC, pm.`nim` ASC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rowsData = $stmt->fetchAll();

    $excelRows = [
        ['NIM', 'Nama Mahasiswa', 'Kelas', 'Kelompok Diskusi', 'Pertemuan', 'Tanggal', 'Status Kehadiran', 'Catatan Evaluasi'],
    ];

    $statusMap = [
        'hadir' => 'Hadir',
        'izin' => 'Izin',
        'sakit' => 'Sakit',
        'alpa' => 'Alpa',
    ];

    foreach ($rowsData as $r) {
        $stCode = $r['status_kehadiran'] ?? '';
        $excelRows[] = [
            $r['nim'],
            $r['nama_lengkap'],
            $r['nama_kelas'],
            $r['nama_kelompok'],
            'Pertemuan ' . $pertemuanKe,
            $r['tanggal_pertemuan'] ?: $dateStr,
            $statusMap[$stCode] ?? 'Hadir',
            $r['catatan_evaluasi'] ?? '',
        ];
    }

    $xlsxBin = generate_xlsx_binary($excelRows, 'Pertemuan ' . $pertemuanKe);
    $fileName = 'Rekap_Absensi_OCEP_Pertemuan_' . $pertemuanKe . '_' . date('Ymd') . '.xlsx';

    header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    header('Content-Disposition: attachment; filename="' . $fileName . '"');
    header('Content-Length: ' . strlen($xlsxBin));
    header('Cache-Control: max-age=0');
    echo $xlsxBin;
    exit;
}

require_csrf_header();
if ($method !== 'POST' && $method !== 'PUT' && $method !== 'DELETE') {
    send_error('Metode HTTP tidak diizinkan.', 405);
}

$body = read_json_body();
$action = $body['action'] ?? '';
$activePeriode = get_active_periode($pdo);
$defaultPeriodeId = $activePeriode['id_periode'];

// 1. Kelola Periode OCEP (HANYA Koordinator)
if ($action === 'period_create') {
    $me = require_roles($pdo, ['koordinator']);
    $name = trim((string) ($body['name'] ?? ''));
    $openReg = trim((string) ($body['openRegDate'] ?? date('Y-m-d')));
    $closeReg = trim((string) ($body['closeRegDate'] ?? date('Y-m-d', strtotime('+30 days'))));
    $startDate = trim((string) ($body['startDate'] ?? date('Y-m-d', strtotime('+35 days'))));
    $endDate = trim((string) ($body['endDate'] ?? date('Y-m-d', strtotime('+90 days'))));
    $status = strtolower(trim((string) ($body['status'] ?? 'draft')));

    if ($name === '') {
        send_error('Nama periode OCEP wajib diisi.', 422);
    }
    if (!in_array($status, ['draft', 'pendaftaran', 'berjalan', 'selesai', 'ditutup'], true)) {
        $status = 'draft';
    }

    $newId = 'prd-' . time() . '-' . random_int(100, 999);
    $stmt = $pdo->prepare("
        INSERT INTO `periode_ocep` (
            `id_periode`, `nama_periode`, `tanggal_buka_pendaftaran`, `tanggal_tutup_pendaftaran`,
            `tanggal_mulai`, `tanggal_selesai`, `status_periode`, `dibuat_oleh`
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([$newId, $name, $openReg, $closeReg, $startDate, $endDate, $status, $me['id']]);

    send_json([
        'ok' => true,
        'message' => "Periode OCEP \"$name\" berhasil dibuat.",
        'data' => data_for_user($pdo, $me),
    ], 201);
}

if ($action === 'period_update_status') {
    $me = require_roles($pdo, ['koordinator']);
    $periodId = trim((string) ($body['periodId'] ?? ''));
    $status = strtolower(trim((string) ($body['status'] ?? '')));

    if ($periodId === '' || !in_array($status, ['draft', 'pendaftaran', 'berjalan', 'selesai', 'ditutup'], true)) {
        send_error('ID periode atau status periode tidak valid.', 422);
    }

    $stmt = $pdo->prepare('UPDATE `periode_ocep` SET `status_periode` = ? WHERE `id_periode` = ?');
    $stmt->execute([$status, $periodId]);

    send_json([
        'ok' => true,
        'message' => "Status periode berhasil diubah menjadi \"$status\".",
        'data' => data_for_user($pdo, $me),
    ]);
}

if ($action === 'period_update') {
    $me = require_roles($pdo, ['koordinator']);
    $periodId = trim((string) ($body['periodId'] ?? ''));
    $name = trim((string) ($body['name'] ?? ''));
    $openReg = trim((string) ($body['openRegDate'] ?? ''));
    $closeReg = trim((string) ($body['closeRegDate'] ?? ''));
    $startDate = trim((string) ($body['startDate'] ?? ''));
    $endDate = trim((string) ($body['endDate'] ?? ''));
    $status = strtolower(trim((string) ($body['status'] ?? 'draft')));

    if ($periodId === '' || $name === '') {
        send_error('ID dan nama periode wajib diisi.', 422);
    }
    if (!in_array($status, ['draft', 'pendaftaran', 'berjalan', 'selesai', 'ditutup'], true)) {
        send_error('Status periode tidak valid.', 422);
    }

    $stmt = $pdo->prepare("
        UPDATE `periode_ocep`
        SET `nama_periode` = ?, `tanggal_buka_pendaftaran` = ?, `tanggal_tutup_pendaftaran` = ?,
            `tanggal_mulai` = ?, `tanggal_selesai` = ?, `status_periode` = ?
        WHERE `id_periode` = ?
    ");
    $stmt->execute([$name, $openReg, $closeReg, $startDate, $endDate, $status, $periodId]);

    send_json([
        'ok' => true,
        'message' => "Data periode \"$name\" berhasil diperbarui.",
        'data' => data_for_user($pdo, $me),
    ]);
}

if ($action === 'period_delete') {
    $me = require_roles($pdo, ['koordinator']);
    $periodId = trim((string) ($body['periodId'] ?? ''));
    if ($periodId === '') {
        send_error('ID periode wajib diisi.', 422);
    }
    $chkReg = $pdo->prepare('SELECT COUNT(*) FROM `pendaftaran_mhs` WHERE `id_periode` = ?');
    $chkReg->execute([$periodId]);
    $chkCls = $pdo->prepare('SELECT COUNT(*) FROM `kelas` WHERE `id_periode` = ?');
    $chkCls->execute([$periodId]);
    if ((int) $chkReg->fetchColumn() > 0 || (int) $chkCls->fetchColumn() > 0) {
        send_error('Periode tidak dapat dihapus karena masih memiliki data pendaftaran atau kelas. Ubah statusnya menjadi Ditutup atau Selesai.', 422);
    }
    $pdo->prepare('DELETE FROM `periode_ocep` WHERE `id_periode` = ?')->execute([$periodId]);

    send_json([
        'ok' => true,
        'message' => 'Periode OCEP berhasil dihapus.',
        'data' => data_for_user($pdo, $me),
    ]);
}

// 2. Kelola Kelas, Kuota & Penetapan Mentor Kelas (HANYA Koordinator)
if ($action === 'class_create') {
    $me = require_roles($pdo, ['koordinator']);
    $name = trim((string) ($body['name'] ?? ''));
    $schedule = trim((string) ($body['schedule'] ?? 'Sabtu, 09:00 - 11:00 WIB'));
    $day = trim((string) ($body['day'] ?? ''));
    $time = trim((string) ($body['time'] ?? ''));
    $mentorId = trim((string) ($body['mentorId'] ?? ''));
    $mentorDisplay = trim((string) ($body['mentor'] ?? ''));
    $quota = max(1, min(500, (int) ($body['quota'] ?? 25)));
    $level = trim((string) ($body['level'] ?? 'General English & Culture'));
    $zoomLink = trim((string) ($body['zoomLink'] ?? 'https://zoom.us/j/98234112098'));
    $periodId = trim((string) ($body['periodId'] ?? $defaultPeriodeId));

    if ($name === '') {
        send_error('Nama kelas wajib diisi.', 422);
    }

    if ($day === '' && $time === '') {
        $parts = explode(',', $schedule, 2);
        $day = trim($parts[0] ?? 'Sabtu') ?: 'Sabtu';
        $time = trim($parts[1] ?? $schedule) ?: '09:00 - 11:00 WIB';
    }

    if ($mentorId !== '') {
        $mStmt = $pdo->prepare('SELECT `nama_lengkap` FROM `users` WHERE `id_user` = ? LIMIT 1');
        $mStmt->execute([$mentorId]);
        $mName = $mStmt->fetchColumn();
        if ($mName && $mentorDisplay === '') {
            $mentorDisplay = (string) $mName;
        }
    } else {
        $mentorId = null;
    }

    $id = 'cls-' . time() . '-' . random_int(100, 999);
    $stmt = $pdo->prepare("
        INSERT INTO `kelas` (
            `id_kelas`, `id_periode`, `id_mentor`, `ditetapkan_oleh`, `nama_kelas`,
            `jadwal_hari`, `jadwal_jam`, `kuota_maksimal`, `link_zoom_kelas`, `level_kelas`, `nama_mentor_display`
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([
        $id, $periodId, $mentorId, $me['id'], $name,
        $day, $time, $quota, $zoomLink, $level, $mentorDisplay ?: 'Tim Mentor OCEP',
    ]);

    send_json([
        'ok' => true,
        'message' => "Kelas \"$name\" berhasil ditambahkan.",
        'data' => data_for_user($pdo, $me),
    ], 201);
}

if ($action === 'class_update' || $action === 'class_update_quota') {
    $me = require_roles($pdo, ['koordinator']);
    $classId = trim((string) ($body['classId'] ?? ''));
    $quota = max(1, min(500, (int) ($body['quota'] ?? 25)));
    $mentorId = isset($body['mentorId']) ? trim((string) $body['mentorId']) : null;

    if ($classId === '') {
        send_error('ID kelas tidak valid.', 422);
    }

    $cntStmt = $pdo->prepare('SELECT COUNT(*) FROM `peserta_kelas` WHERE `id_kelas` = ?');
    $cntStmt->execute([$classId]);
    $enrolled = (int) $cntStmt->fetchColumn();
    if ($quota < $enrolled) {
        send_error("Kuota maksimal ($quota) tidak boleh lebih kecil dari jumlah peserta aktif saat ini ($enrolled).", 422);
    }

    if ($action === 'class_update') {
        $name = trim((string) ($body['name'] ?? ''));
        $periodId = trim((string) ($body['periodId'] ?? $defaultPeriodeId));
        $day = trim((string) ($body['day'] ?? 'Sabtu'));
        $time = trim((string) ($body['time'] ?? '09:00 - 11:00 WIB'));
        $zoomLink = trim((string) ($body['zoomLink'] ?? ''));
        $level = trim((string) ($body['level'] ?? 'Intermediate Conversational'));
        if ($name === '') {
            send_error('Nama kelas wajib diisi.', 422);
        }
        $mName = 'Tim Mentor OCEP';
        if ($mentorId !== null && $mentorId !== '') {
            $mStmt = $pdo->prepare('SELECT `nama_lengkap` FROM `users` WHERE `id_user` = ? LIMIT 1');
            $mStmt->execute([$mentorId]);
            $mName = (string) ($mStmt->fetchColumn() ?: 'Mentor OCEP');
        } else {
            $mentorId = null;
        }
        $stmt = $pdo->prepare("
            UPDATE `kelas`
            SET `id_periode` = ?, `id_mentor` = ?, `nama_kelas` = ?, `jadwal_hari` = ?,
                `jadwal_jam` = ?, `kuota_maksimal` = ?, `link_zoom_kelas` = ?,
                `level_kelas` = ?, `nama_mentor_display` = ?
            WHERE `id_kelas` = ?
        ");
        $stmt->execute([$periodId, $mentorId, $name, $day, $time, $quota, $zoomLink, $level, $mName, $classId]);
    } elseif ($mentorId !== null && $mentorId !== '') {
        $mStmt = $pdo->prepare('SELECT `nama_lengkap` FROM `users` WHERE `id_user` = ? LIMIT 1');
        $mStmt->execute([$mentorId]);
        $mName = (string) ($mStmt->fetchColumn() ?: 'Mentor OCEP');
        $stmt = $pdo->prepare('UPDATE `kelas` SET `kuota_maksimal` = ?, `id_mentor` = ?, `nama_mentor_display` = ? WHERE `id_kelas` = ?');
        $stmt->execute([$quota, $mentorId, $mName, $classId]);
    } else {
        $stmt = $pdo->prepare('UPDATE `kelas` SET `kuota_maksimal` = ? WHERE `id_kelas` = ?');
        $stmt->execute([$quota, $classId]);
    }

    send_json([
        'ok' => true,
        'message' => 'Data dan kuota kelas berhasil diperbarui.',
        'data' => data_for_user($pdo, $me),
    ]);
}

if ($action === 'class_delete') {
    $me = require_roles($pdo, ['koordinator']);
    $classId = trim((string) ($body['classId'] ?? ''));
    if ($classId === '') {
        send_error('ID kelas tidak valid.', 422);
    }

    $pdo->prepare('DELETE FROM `kelas` WHERE `id_kelas` = ?')->execute([$classId]);

    send_json([
        'ok' => true,
        'message' => 'Kelas berhasil dihapus.',
        'data' => data_for_user($pdo, $me),
    ]);
}

// 3. Publikasi Pengumuman & Link Zoom (HANYA Koordinator)
if ($action === 'announcement_create') {
    $me = require_roles($pdo, ['koordinator']);
    $title = trim((string) ($body['title'] ?? ''));
    $date = trim((string) ($body['date'] ?? ''));
    $zoomLink = trim((string) ($body['zoomLink'] ?? ''));
    $meetingId = trim((string) ($body['meetingId'] ?? ''));
    $passcode = trim((string) ($body['passcode'] ?? ''));
    $targetClass = trim((string) ($body['targetClass'] ?? 'Semua Kelas'));
    $classId = trim((string) ($body['classId'] ?? ''));
    $rawPeriodId = trim((string) ($body['periodId'] ?? ''));
    $periodIdVal = ($rawPeriodId === '' || $rawPeriodId === 'all') ? null : $rawPeriodId;
    $note = trim((string) ($body['note'] ?? ''));

    if ($title === '' || $zoomLink === '') {
        send_error('Judul pengumuman dan URL Link Zoom wajib diisi.', 422);
    }

    if ($classId === '' && $targetClass !== '' && $targetClass !== 'Semua Kelas') {
        $cStmt = $pdo->prepare('SELECT `id_kelas` FROM `kelas` WHERE `nama_kelas` = ? OR `id_kelas` = ? LIMIT 1');
        $cStmt->execute([$targetClass, $targetClass]);
        $classId = (string) ($cStmt->fetchColumn() ?: '');
    }

    $id = 'ann-' . time() . '-' . random_int(100, 999);
    $stmt = $pdo->prepare("
        INSERT INTO `pengumuman` (
            `id_pengumuman`, `id_penulis`, `id_periode`, `id_kelas`,
            `judul`, `isi_konten`, `link_zoom_umum`, `jadwal_tampil`, `meeting_id`, `passcode`
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([
        $id,
        $me['id'],
        $periodIdVal,
        $classId !== '' ? $classId : null,
        $title,
        $note !== '' ? $note : 'Harap bergabung tepat waktu melalui link Zoom yang tersedia.',
        $zoomLink,
        $date,
        $meetingId,
        $passcode,
    ]);

    send_json([
        'ok' => true,
        'message' => 'Pengumuman Link Zoom berhasil dipublikasikan.',
        'data' => data_for_user($pdo, $me),
    ], 201);
}

if ($action === 'announcement_delete') {
    $me = require_roles($pdo, ['koordinator']);
    $id = trim((string) ($body['id'] ?? ''));
    if ($id === '') {
        send_error('ID pengumuman tidak valid.', 422);
    }
    $pdo->prepare('DELETE FROM `pengumuman` WHERE `id_pengumuman` = ?')->execute([$id]);

    send_json([
        'ok' => true,
        'message' => 'Pengumuman berhasil dihapus.',
        'data' => data_for_user($pdo, $me),
    ]);
}

// 4. Unggah Dokumen Template Komitmen (HANYA Koordinator)
if ($action === 'template_create') {
    $me = require_roles($pdo, ['koordinator']);
    $title = trim((string) ($body['title'] ?? ''));
    $category = trim((string) ($body['category'] ?? 'Template Komitmen'));
    $description = trim((string) ($body['description'] ?? ''));
    $fileName = trim((string) ($body['fileName'] ?? ''));
    $version = trim((string) ($body['version'] ?? 'v1.0'));

    if ($title === '') {
        send_error('Judul dokumen template wajib diisi.', 422);
    }
    if ($fileName === '') {
        $fileName = preg_replace('/[^A-Za-z0-9._-]/', '_', $title) . '.pdf';
    }

    $id = 'tpl-' . time() . '-' . random_int(100, 999);
    $stmt = $pdo->prepare("
        INSERT INTO `dokumen_template` (
            `id_template`, `diunggah_oleh`, `judul_dokumen`, `jenis_dokumen`,
            `deskripsi`, `file_path`, `versi`, `is_active`
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    ");
    $stmt->execute([$id, $me['id'], $title, $category, $description, $fileName, $version ?: 'v1.0']);

    send_json([
        'ok' => true,
        'message' => 'Template dokumen komitmen berhasil diunggah oleh Koordinator.',
        'data' => data_for_user($pdo, $me),
    ], 201);
}

if ($action === 'template_toggle') {
    $me = require_roles($pdo, ['koordinator']);
    $id = trim((string) ($body['id'] ?? ''));
    $isActive = !empty($body['isActive']) ? 1 : 0;
    if ($id === '') {
        send_error('ID template tidak valid.', 422);
    }
    $pdo->prepare('UPDATE `dokumen_template` SET `is_active` = ? WHERE `id_template` = ?')->execute([$isActive, $id]);
    send_json([
        'ok' => true,
        'message' => 'Status aktif template berhasil diperbarui.',
        'data' => data_for_user($pdo, $me),
    ]);
}

if ($action === 'template_delete') {
    $me = require_roles($pdo, ['koordinator']);
    $id = trim((string) ($body['id'] ?? ''));
    if ($id === '') {
        send_error('ID template tidak valid.', 422);
    }
    $pdo->prepare('UPDATE `pendaftaran_mhs` SET `id_template_komitmen` = NULL WHERE `id_template_komitmen` = ?')->execute([$id]);
    $pdo->prepare('DELETE FROM `dokumen_template` WHERE `id_template` = ?')->execute([$id]);
    send_json([
        'ok' => true,
        'message' => 'Template dokumen berhasil dihapus.',
        'data' => data_for_user($pdo, $me),
    ]);
}

// 5. Unggah Materi Pembelajaran (HANYA Koordinator; Mentor tidak mengunggah materi utama)
if ($action === 'material_create') {
    $me = require_roles($pdo, ['koordinator']);
    $title = trim((string) ($body['title'] ?? ''));
    $category = trim((string) ($body['category'] ?? 'English Conversation'));
    $classId = trim((string) ($body['classId'] ?? 'cls-1'));
    $fileType = strtoupper(trim((string) ($body['fileType'] ?? 'PDF')));
    $fileName = trim((string) ($body['fileName'] ?? ''));
    $description = trim((string) ($body['description'] ?? ''));

    if ($title === '') {
        send_error('Judul materi pembelajaran wajib diisi.', 422);
    }
    if ($fileName === '') {
        $fileName = preg_replace('/[^A-Za-z0-9._-]/', '_', $title) . '.' . strtolower($fileType);
    }

    $id = 'mat-' . time() . '-' . random_int(100, 999);
    $stmt = $pdo->prepare("
        INSERT INTO `materi` (
            `id_materi`, `id_kelas`, `diunggah_oleh`, `judul_materi`,
            `kategori_topik`, `deskripsi`, `file_path`, `tipe_file`
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([$id, $classId, $me['id'], $title, $category, $description, $fileName, $fileType]);

    send_json([
        'ok' => true,
        'message' => 'Materi pembelajaran berhasil diunggah oleh Koordinator.',
        'data' => data_for_user($pdo, $me),
    ], 201);
}

if ($action === 'material_delete') {
    $me = require_roles($pdo, ['koordinator']);
    $id = trim((string) ($body['id'] ?? ''));
    if ($id === '') {
        send_error('ID materi tidak valid.', 422);
    }
    $pdo->prepare('DELETE FROM `materi` WHERE `id_materi` = ?')->execute([$id]);
    send_json([
        'ok' => true,
        'message' => 'Materi pembelajaran berhasil dihapus.',
        'data' => data_for_user($pdo, $me),
    ]);
}

// 6. Buat & Hapus Kelompok Diskusi (Mentor & Koordinator)
if ($action === 'group_create') {
    $me = require_roles($pdo, ['mentor', 'koordinator']);
    $name = trim((string) ($body['name'] ?? ''));
    $classId = trim((string) ($body['classId'] ?? 'cls-1'));
    $quota = max(1, min(100, (int) ($body['quota'] ?? 10)));
    $waLink = trim((string) ($body['waLink'] ?? ''));
    $topic = trim((string) ($body['topic'] ?? 'Cross-Cultural Exchange'));
    $facilitator = trim((string) ($body['facilitator'] ?? ''));

    if ($name === '') {
        send_error('Nama kelompok diskusi wajib diisi.', 422);
    }
    assert_mentor_owns_class($pdo, $me, $classId);

    $name = str_replace(['ÔÇö', 'â€”', '—'], '-', $name);
    $id = 'grp-' . time() . '-' . random_int(100, 999);
    $mentorId = ($me['role'] === 'mentor') ? $me['id'] : null;

    $stmt = $pdo->prepare("
        INSERT INTO `kelompok_diskusi` (
            `id_kelompok`, `id_kelas`, `nama_kelompok`, `kuota_kelompok`,
            `id_mentor`, `link_wa_kelompok`, `topik_bahasan`, `fasilitator`
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([$id, $classId, $name, $quota, $mentorId, $waLink, $topic, $facilitator ?: $me['name']]);

    send_json([
        'ok' => true,
        'message' => "Kelompok diskusi \"$name\" berhasil dibuat.",
        'data' => data_for_user($pdo, $me),
    ], 201);
}

if ($action === 'group_delete') {
    $me = require_roles($pdo, ['mentor', 'koordinator']);
    $groupId = trim((string) ($body['groupId'] ?? ''));
    if ($groupId === '') {
        send_error('ID kelompok tidak valid.', 422);
    }
    $gStmt = $pdo->prepare('SELECT `id_kelas` FROM `kelompok_diskusi` WHERE `id_kelompok` = ? LIMIT 1');
    $gStmt->execute([$groupId]);
    $gClassId = $gStmt->fetchColumn();
    if (!$gClassId) {
        send_error('Kelompok diskusi tidak ditemukan.', 404);
    }
    assert_mentor_owns_class($pdo, $me, (string) $gClassId);
    $pdo->prepare('UPDATE `peserta_kelas` SET `id_kelompok` = NULL WHERE `id_kelompok` = ?')->execute([$groupId]);
    $pdo->prepare('DELETE FROM `kelompok_diskusi` WHERE `id_kelompok` = ?')->execute([$groupId]);
    send_json([
        'ok' => true,
        'message' => 'Kelompok diskusi berhasil dihapus.',
        'data' => data_for_user($pdo, $me),
    ]);
}

// 7. Buat Jadwal Pertemuan Kelas (Mentor & Koordinator)
if ($action === 'session_create') {
    $me = require_roles($pdo, ['mentor', 'koordinator']);
    $classId = trim((string) ($body['classId'] ?? 'cls-1'));
    $sessionNumber = max(1, (int) ($body['sessionNumber'] ?? 1));
    $title = trim((string) ($body['title'] ?? ("Pertemuan $sessionNumber")));
    $date = trim((string) ($body['date'] ?? date('Y-m-d')));
    $zoomLink = trim((string) ($body['zoomLink'] ?? ''));
    $fileMateri = trim((string) ($body['fileMateri'] ?? ''));

    assert_mentor_owns_class($pdo, $me, $classId);

    $stmt = $pdo->prepare("
        SELECT `id_pertemuan` FROM `pertemuan`
        WHERE `id_kelas` = ? AND `pertemuan_ke` = ?
        LIMIT 1
    ");
    $stmt->execute([$classId, $sessionNumber]);
    $existingId = $stmt->fetchColumn();

    if ($existingId) {
        $upd = $pdo->prepare("
            UPDATE `pertemuan`
            SET `judul_materi` = ?, `tanggal_pertemuan` = ?, `link_zoom_sesi` = ?, `file_materi` = ?
            WHERE `id_pertemuan` = ?
        ");
        $upd->execute([$title, $date, $zoomLink, $fileMateri, $existingId]);
    } else {
        $newId = "prt-{$classId}-{$sessionNumber}-" . random_int(100, 999);
        $ins = $pdo->prepare("
            INSERT INTO `pertemuan` (`id_pertemuan`, `id_kelas`, `pertemuan_ke`, `judul_materi`, `file_materi`, `link_zoom_sesi`, `tanggal_pertemuan`)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $ins->execute([$newId, $classId, $sessionNumber, $title, $fileMateri, $zoomLink, $date]);
    }

    send_json([
        'ok' => true,
        'message' => "Jadwal Pertemuan $sessionNumber berhasil disimpan.",
        'data' => data_for_user($pdo, $me),
    ]);
}

// Helper internal: pastikan baris pertemuan untuk (id_kelas, pertemuan_ke) tersedia
function ensure_pertemuan_id(PDO $pdo, string $classId, int $pertemuanKe, string $date): string
{
    $stmt = $pdo->prepare('SELECT `id_pertemuan` FROM `pertemuan` WHERE `id_kelas` = ? AND `pertemuan_ke` = ? LIMIT 1');
    $stmt->execute([$classId, $pertemuanKe]);
    $id = $stmt->fetchColumn();
    if ($id) {
        if ($date !== '') {
            $pdo->prepare('UPDATE `pertemuan` SET `tanggal_pertemuan` = ? WHERE `id_pertemuan` = ?')->execute([$date, $id]);
        }
        return (string) $id;
    }

    $newId = 'prt-' . preg_replace('/[^A-Za-z0-9]/', '', $classId) . '-' . $pertemuanKe;
    $ins = $pdo->prepare("
        INSERT INTO `pertemuan` (`id_pertemuan`, `id_kelas`, `pertemuan_ke`, `judul_materi`, `file_materi`, `link_zoom_sesi`, `tanggal_pertemuan`)
        VALUES (?, ?, ?, ?, '', '', ?)
    ");
    $ins->execute([
        $newId,
        $classId,
        $pertemuanKe,
        "Pertemuan $pertemuanKe",
        $date ?: date('Y-m-d'),
    ]);
    return $newId;
}

// 8. Pengisian Presensi Pertemuan (Mentor & Koordinator)
if ($action === 'attendance_mark') {
    $me = require_roles($pdo, ['mentor', 'koordinator']);
    $studentId = trim((string) ($body['studentId'] ?? ''));
    $sessionStr = trim((string) ($body['session'] ?? 'Pertemuan 1'));
    $date = trim((string) ($body['date'] ?? date('Y-m-d')));
    $rawStatus = strtolower(trim((string) ($body['status'] ?? 'hadir')));
    $note = trim((string) ($body['note'] ?? ''));

    if (!in_array($rawStatus, ['hadir', 'izin', 'sakit', 'alpa'], true)) {
        send_error('Status kehadiran tidak valid (gunakan: hadir, izin, sakit, atau alpa).', 422);
    }

    $pertemuanKe = 1;
    if (preg_match('/(\d+)/', $sessionStr, $m)) {
        $pertemuanKe = max(1, (int) $m[1]);
    }

    $stStmt = $pdo->prepare("
        SELECT pk.`id_peserta`, pk.`id_kelas`, u.`nama_lengkap`
        FROM `peserta_kelas` pk
        INNER JOIN `pendaftaran_mhs` pm ON pm.`id_pendaftaran` = pk.`id_pendaftaran`
        INNER JOIN `users` u ON u.`id_user` = pm.`id_user`
        WHERE pm.`id_user` = ? AND pm.`id_periode` = ?
        LIMIT 1
    ");
    $stStmt->execute([$studentId, $defaultPeriodeId]);
    $peserta = $stStmt->fetch();

    if (!$peserta) {
        send_error('Mahasiswa belum ditempatkan di kelas peserta_kelas sehingga belum dapat diabsen.', 422);
    }
    assert_mentor_owns_class($pdo, $me, (string) $peserta['id_kelas']);

    $pertemuanId = ensure_pertemuan_id($pdo, $peserta['id_kelas'], $pertemuanKe, $date);

    $chk = $pdo->prepare('SELECT `id_absensi` FROM `absensi` WHERE `id_pertemuan` = ? AND `id_peserta` = ? LIMIT 1');
    $chk->execute([$pertemuanId, $peserta['id_peserta']]);
    $existingAbsId = $chk->fetchColumn();

    if ($existingAbsId) {
        $upd = $pdo->prepare("
            UPDATE `absensi`
            SET `status_kehadiran` = ?, `waktu_absen` = NOW(), `diinput_oleh` = ?, `catatan_evaluasi` = ?
            WHERE `id_absensi` = ?
        ");
        $upd->execute([$rawStatus, $me['id'], $note, $existingAbsId]);
    } else {
        $absId = 'abs-' . time() . '-' . random_int(100, 999);
        $ins = $pdo->prepare("
            INSERT INTO `absensi` (`id_absensi`, `id_pertemuan`, `id_peserta`, `status_kehadiran`, `waktu_absen`, `diinput_oleh`, `catatan_evaluasi`)
            VALUES (?, ?, ?, ?, NOW(), ?, ?)
        ");
        $ins->execute([$absId, $pertemuanId, $peserta['id_peserta'], $rawStatus, $me['id'], $note]);
    }

    send_json([
        'ok' => true,
        'message' => "Presensi {$peserta['nama_lengkap']} (Pertemuan $pertemuanKe): " . ucfirst($rawStatus),
        'data' => data_for_user($pdo, $me),
    ]);
}

// 9. Import Rekap Absensi dari data tervalidasi / Excel (.xlsx)
if ($action === 'attendance_import') {
    $me = require_roles($pdo, ['mentor', 'koordinator']);
    $rows = $body['rows'] ?? [];
    $defaultSession = trim((string) ($body['defaultSession'] ?? 'Pertemuan 1'));
    $defaultDate = trim((string) ($body['defaultDate'] ?? date('Y-m-d')));
    $filterClassId = trim((string) ($body['classId'] ?? 'all'));

    if (!is_array($rows) || count($rows) === 0) {
        send_error('Data import absensi kosong atau tidak valid.', 422);
    }
    if ($filterClassId !== '' && $filterClassId !== 'all') {
        assert_mentor_owns_class($pdo, $me, $filterClassId);
    }

    $validStatuses = ['hadir', 'izin', 'sakit', 'alpa'];
    $seenKeys = [];
    $imported = 0;
    $errors = [];

    $findPeserta = $pdo->prepare("
        SELECT pk.`id_peserta`, pk.`id_kelas`, k.`id_mentor`, pm.`nim`, u.`nama_lengkap`
        FROM `peserta_kelas` pk
        INNER JOIN `kelas` k ON k.`id_kelas` = pk.`id_kelas`
        INNER JOIN `pendaftaran_mhs` pm ON pm.`id_pendaftaran` = pk.`id_pendaftaran`
        INNER JOIN `users` u ON u.`id_user` = pm.`id_user`
        WHERE pm.`nim` = ? AND pm.`id_periode` = ?
        LIMIT 1
    ");
    $chkAbs = $pdo->prepare('SELECT `id_absensi` FROM `absensi` WHERE `id_pertemuan` = ? AND `id_peserta` = ? LIMIT 1');
    $updAbs = $pdo->prepare('UPDATE `absensi` SET `status_kehadiran` = ?, `waktu_absen` = NOW(), `diinput_oleh` = ?, `catatan_evaluasi` = ? WHERE `id_absensi` = ?');
    $insAbs = $pdo->prepare('INSERT INTO `absensi` (`id_absensi`, `id_pertemuan`, `id_peserta`, `status_kehadiran`, `waktu_absen`, `diinput_oleh`, `catatan_evaluasi`) VALUES (?, ?, ?, ?, NOW(), ?, ?)');

    $pdo->beginTransaction();
    try {
        foreach ($rows as $idx => $r) {
            $rowNum = $idx + 2;
            $nim = trim((string) ($r['nim'] ?? ''));
            if ($nim === '') {
                $errors[] = "Baris $rowNum: Kolom NIM kosong.";
                continue;
            }

            $sessionStr = trim((string) ($r['session'] ?? $defaultSession)) ?: $defaultSession;
            $pertemuanKe = 1;
            if (preg_match('/(\d+)/', $sessionStr, $m)) {
                $pertemuanKe = max(1, (int) $m[1]);
            }

            $dupKey = strtolower($nim) . '#' . $pertemuanKe;
            if (isset($seenKeys[$dupKey])) {
                $errors[] = "Baris $rowNum: Duplikasi NIM $nim pada Pertemuan $pertemuanKe di dalam file yang sama.";
                continue;
            }
            $seenKeys[$dupKey] = true;

            $findPeserta->execute([$nim, $defaultPeriodeId]);
            $peserta = $findPeserta->fetch();
            if (!$peserta) {
                $errors[] = "Baris $rowNum: NIM $nim tidak terdaftar sebagai peserta kelas aktif.";
                continue;
            }
            if ($me['role'] === 'mentor' && $peserta['id_mentor'] !== $me['id']) {
                $errors[] = "Baris $rowNum: NIM $nim bukan peserta kelas yang ditugaskan kepada Anda.";
                continue;
            }
            if ($filterClassId !== '' && $filterClassId !== 'all' && $peserta['id_kelas'] !== $filterClassId) {
                $errors[] = "Baris $rowNum: NIM $nim tidak berada di kelas yang dipilih.";
                continue;
            }

            $rawSt = strtolower(trim((string) ($r['status'] ?? 'hadir')));
            if (!in_array($rawSt, $validStatuses, true)) {
                $errors[] = "Baris $rowNum: Status kehadiran '$rawSt' tidak valid (harus Hadir/Izin/Sakit/Alpa).";
                continue;
            }

            $date = trim((string) ($r['date'] ?? $defaultDate)) ?: $defaultDate;
            $note = trim((string) ($r['note'] ?? ''));

            $pertemuanId = ensure_pertemuan_id($pdo, $peserta['id_kelas'], $pertemuanKe, $date);

            $chkAbs->execute([$pertemuanId, $peserta['id_peserta']]);
            $existingId = $chkAbs->fetchColumn();
            if ($existingId) {
                $updAbs->execute([$rawSt, $me['id'], $note, $existingId]);
            } else {
                $absId = 'abs-' . time() . '-' . $idx . '-' . random_int(100, 999);
                $insAbs->execute([$absId, $pertemuanId, $peserta['id_peserta'], $rawSt, $me['id'], $note]);
            }
            $imported++;
        }

        if ($imported === 0 && !empty($errors)) {
            $pdo->rollBack();
            send_error('Import dibatalkan karena tidak ada baris valid: ' . implode(' | ', array_slice($errors, 0, 3)), 422);
        }

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        send_error('Gagal mengimpor data absensi: ' . $e->getMessage(), 500);
    }

    $msg = "Berhasil mengimpor $imported data presensi mahasiswa.";
    if (!empty($errors)) {
        $msg .= ' (' . count($errors) . ' baris dilewati: ' . implode('; ', array_slice($errors, 0, 2)) . ')';
    }

    send_json([
        'ok' => true,
        'message' => $msg,
        'importedCount' => $imported,
        'warnings' => $errors,
        'data' => data_for_user($pdo, $me),
    ]);
}

send_error('Action tidak dikenali pada endpoint academic.', 400);
