<?php
require_once __DIR__ . '/_bootstrap.php';

$pdo = get_pdo();
require_csrf_header();

$method = $_SERVER['REQUEST_METHOD'] ?? 'POST';
if ($method !== 'POST' && $method !== 'PUT') {
    send_error('Metode HTTP tidak diizinkan.', 405);
}

$body = read_json_body();
$action = $body['action'] ?? '';
$activePeriode = get_active_periode($pdo);
$defaultPeriodeId = trim((string) ($body['periodId'] ?? '')) ?: $activePeriode['id_periode'];
require_once __DIR__ . '/_registration.php';

// 1. Verifikasi Berkas Administrasi Pendaftaran (HANYA Koordinator)
if ($action === 'verify') {
    $me = require_roles($pdo, ['koordinator']);
    $userId = trim((string) ($body['userId'] ?? ''));
    $rawStatus = trim((string) ($body['status'] ?? ''));
    $catatan = trim((string) ($body['note'] ?? $body['catatan'] ?? ''));

    if (!in_array(strtolower($rawStatus), ['valid', 'revisi', 'ditolak'], true)) send_error('Status verifikasi tidak valid.', 422);
    $statusCode = parse_verif_code($rawStatus);
    if ($userId === '') {
        send_error('ID mahasiswa wajib disertakan.', 422);
    }

    $stmt = $pdo->prepare("
        SELECT `id_pendaftaran`, `status_pengajuan`, `status_verif_admin`, `status_seleksi_prodi`
        FROM `pendaftaran_mhs`
        WHERE `id_user` = ? AND `id_periode` = ?
        LIMIT 1
    ");
    $stmt->execute([$userId, $defaultPeriodeId]);
    $reg = $stmt->fetch();

    if (!$reg) {
        send_error('Data pendaftaran mahasiswa pada periode ini tidak ditemukan.', 404);
    }

    // Aturan Bisnis: Koordinator hanya bisa memverifikasi pendaftaran berstatus 'diajukan'
    if ($reg['status_pengajuan'] !== 'diajukan') {
        send_error('Pendaftaran masih berstatus DRAFT. Koordinator hanya dapat memverifikasi pendaftaran yang sudah DIAJUKAN.', 422);
    }
    if ($reg['status_seleksi_prodi'] !== 'menunggu') send_error('Administrasi yang sudah diseleksi tidak dapat diubah.', 422);

    if (scalar_query($pdo, 'SELECT 1 FROM peserta_kelas WHERE id_pendaftaran=?', [$reg['id_pendaftaran']])) send_error('Peserta sudah ditempatkan; keputusan tidak dapat diubah.', 422);
    $upd = $pdo->prepare("
        UPDATE `pendaftaran_mhs`
        SET `status_verif_admin` = ?,
            `id_admin_verifikator` = ?,
            `catatan_verif_admin` = ?,
            `tgl_verif_admin` = NOW()
        WHERE `id_pendaftaran` = ?
    ");
    $upd->execute([
        $statusCode,
        $me['id'],
        $catatan !== '' ? $catatan : null,
        $reg['id_pendaftaran'],
    ]);

    send_json([
        'ok' => true,
        'message' => 'Status verifikasi administrasi diperbarui menjadi "' . format_verif_label($statusCode) . '".',
        'data' => data_for_user($pdo, $me),
    ]);
}

// 2. Keputusan Seleksi Akademik Prodi (HANYA Kaprodi; DILARANG mengubah verifikasi admin)
if ($action === 'set_selection') {
    $me = require_roles($pdo, ['kaprodi']);
    $userId = trim((string) ($body['userId'] ?? ''));
    $rawStatus = trim((string) ($body['status'] ?? ''));
    $catatan = trim((string) ($body['note'] ?? $body['catatan'] ?? ''));

    assert_candidate_scope($pdo, $me, $userId, $defaultPeriodeId);
    if (!in_array(strtolower($rawStatus), ['lolos', 'tidak_lolos'], true)) send_error('Status seleksi tidak valid.', 422);
    $seleksiCode = parse_seleksi_code($rawStatus);
    if ($userId === '') {
        send_error('ID mahasiswa wajib disertakan.', 422);
    }

    $stmt = $pdo->prepare("
        SELECT `id_pendaftaran`, `status_pengajuan`, `status_verif_admin`, `sumber_pendaftaran`
        FROM `pendaftaran_mhs`
        WHERE `id_user` = ? AND `id_periode` = ?
        LIMIT 1
    ");
    $stmt->execute([$userId, $defaultPeriodeId]);
    $reg = $stmt->fetch();

    if (!$reg) {
        send_error('Data pendaftaran mahasiswa tidak ditemukan.', 404);
    }

    if ($reg['status_pengajuan'] !== 'diajukan' || $reg['status_verif_admin'] !== 'valid') {
        send_error('Kaprodi hanya dapat menyeleksi pendaftar yang berkas administrasinya sudah dinyatakan VALID oleh Koordinator.', 422);
    }

    if (scalar_query($pdo, 'SELECT 1 FROM peserta_kelas WHERE id_pendaftaran=?', [$reg['id_pendaftaran']])) send_error('Peserta sudah ditempatkan; keputusan tidak dapat diubah.', 422);
    $upd = $pdo->prepare("
        UPDATE `pendaftaran_mhs`
        SET `status_seleksi_prodi` = ?,
            `id_kaprodi_seleksi` = ?,
            `catatan_seleksi_prodi` = ?,
            `tgl_seleksi_prodi` = NOW()
        WHERE `id_pendaftaran` = ?
    ");
    $upd->execute([
        $seleksiCode,
        $me['id'],
        $catatan !== '' ? $catatan : null,
        $reg['id_pendaftaran'],
    ]);

    send_json([
        'ok' => true,
        'message' => 'Keputusan seleksi akademik Kaprodi diperbarui menjadi "' . format_seleksi_label($seleksiCode) . '".',
        'data' => data_for_user($pdo, $me),
    ]);
}

// 3. Penetapan Status Akhir Kelulusan (HANYA Koordinator; Pemisahan tegas Lolos vs Lulus; mendukung multi-periode)
if ($action === 'set_completion') {
    $me = require_roles($pdo, ['koordinator']);
    $userId = trim((string) ($body['userId'] ?? ''));
    $pesertaId = trim((string) ($body['pesertaId'] ?? ''));
    $rawStatus = trim((string) ($body['status'] ?? ''));
    $catatan = trim((string) ($body['note'] ?? $body['catatan'] ?? ''));

    if ($rawStatus !== 'lulus') send_error('Hanya keputusan Lulus yang telah memiliki kebijakan.', 422);
    $kelulusanCode = 'lulus';
    if ($userId === '' && $pesertaId === '') {
        send_error('ID mahasiswa atau peserta wajib disertakan.', 422);
    }

    if ($pesertaId !== '') {
        $stmt = $pdo->prepare("
            SELECT pk.`id_peserta`, pm.`status_verif_admin`, pm.`status_seleksi_prodi`
            FROM `peserta_kelas` pk
            INNER JOIN `pendaftaran_mhs` pm ON pm.`id_pendaftaran` = pk.`id_pendaftaran`
            WHERE pk.`id_peserta` = ?
            LIMIT 1
        ");
        $stmt->execute([$pesertaId]);
    } else {
        $stmt = $pdo->prepare("
            SELECT pk.`id_peserta`, pm.`status_verif_admin`, pm.`status_seleksi_prodi`
            FROM `pendaftaran_mhs` pm
            LEFT JOIN `peserta_kelas` pk ON pk.`id_pendaftaran` = pm.`id_pendaftaran`
            WHERE pm.`id_user` = ? AND pm.`id_periode` = ?
            LIMIT 1
        ");
        $stmt->execute([$userId, $defaultPeriodeId]);
    }
    $row = $stmt->fetch();

    if (!$row || !$row['id_peserta']) {
        send_error('Mahasiswa belum ditempatkan ke dalam kelas peserta_kelas. Tempatkan ke kelas terlebih dahulu.', 422);
    }

    $end = scalar_query($pdo, 'SELECT p.tanggal_selesai FROM peserta_kelas pk JOIN kelas k ON k.id_kelas=pk.id_kelas JOIN periode_ocep p ON p.id_periode=k.id_periode WHERE pk.id_peserta=?', [$row['id_peserta']]);
    if (!$end || date('Y-m-d') <= $end) send_error('Kelulusan hanya dapat ditetapkan setelah periode pembelajaran berakhir.', 422);
    $upd = $pdo->prepare("
        UPDATE `peserta_kelas`
        SET `status_kelulusan` = ?,
            `disetujui_oleh` = ?,
            `disetujui_pada` = NOW(),
            `catatan_kelulusan` = ?
        WHERE `id_peserta` = ?
    ");
    $upd->execute([
        $kelulusanCode,
        $me['id'],
        $catatan !== '' ? $catatan : null,
        $row['id_peserta'],
    ]);

    send_json([
        'ok' => true,
        'message' => 'Status akhir kelulusan ditetapkan menjadi "' . format_kelulusan_label($kelulusanCode) . '".',
        'data' => data_for_user($pdo, $me),
    ]);
}

// 4. Penempatan Mahasiswa ke Kelas (HANYA Koordinator, wajib valid + lolos, dengan DB Transaction Locking)
if ($action === 'assign_class') {
    $me = require_roles($pdo, ['koordinator']);
    $userId = trim((string) ($body['userId'] ?? ''));
    $classId = trim((string) ($body['classId'] ?? ''));

    if ($userId === '') {
        send_error('ID mahasiswa tidak valid.', 422);
    }

    $pdo->beginTransaction();
    try {
        $regStmt = $pdo->prepare("
            SELECT `id_pendaftaran`, `id_periode`, `status_pengajuan`, `status_verif_admin`, `status_seleksi_prodi`
            FROM `pendaftaran_mhs`
            WHERE `id_user` = ? AND `id_periode` = ?
            FOR UPDATE
        ");
        $regStmt->execute([$userId, $defaultPeriodeId]);
        $reg = $regStmt->fetch();

        if (!$reg) {
            $pdo->rollBack();
            send_error('Data pendaftaran mahasiswa tidak ditemukan pada periode ini.', 404);
        }

        if ($classId === '') send_error('Penempatan tidak dihapus agar histori tetap tersimpan.', 422);
        // Aturan Bisnis: Penempatan ke peserta_kelas hanya boleh untuk status_verif_admin = 'valid' DAN status_seleksi_prodi = 'lolos'
        if ($reg['status_pengajuan'] !== 'diajukan' || $reg['status_verif_admin'] !== 'valid' || $reg['status_seleksi_prodi'] !== 'lolos') {
            $pdo->rollBack();
            send_error('Penempatan kelas ditolak: Mahasiswa wajib berstatus verifikasi administrasi VALID dan seleksi Kaprodi LOLOS.', 422);
        }

        // Lock baris kelas untuk mencegah race condition over-capacity
        $clsStmt = $pdo->prepare('SELECT `id_kelas`, `id_periode`, `nama_kelas`, `kuota_maksimal` FROM `kelas` WHERE `id_kelas` = ? FOR UPDATE');
        $clsStmt->execute([$classId]);
        $cls = $clsStmt->fetch();

        if (!$cls) {
            $pdo->rollBack();
            send_error('Kelas tujuan tidak ditemukan.', 404);
        }

        if ($cls['id_periode'] !== $reg['id_periode']) {
            $pdo->rollBack();
            send_error('Integritas periode ditolak: Kelas tujuan berada pada periode OCEP yang berbeda dengan pendaftaran mahasiswa.', 422);
        }

        // Cek apakah mahasiswa sudah terdaftar di peserta_kelas
        $curStmt = $pdo->prepare('SELECT `id_peserta`, `id_kelas` FROM `peserta_kelas` WHERE `id_pendaftaran` = ? FOR UPDATE');
        $curStmt->execute([$reg['id_pendaftaran']]);
        $existingPeserta = $curStmt->fetch();

        if (!$existingPeserta || $existingPeserta['id_kelas'] !== $classId) {
            $cntStmt = $pdo->prepare('SELECT COUNT(*) FROM `peserta_kelas` WHERE `id_kelas` = ? FOR UPDATE');
            $cntStmt->execute([$classId]);
            $enrolledCount = (int) $cntStmt->fetchColumn();

            if ($enrolledCount >= (int) $cls['kuota_maksimal']) {
                $pdo->rollBack();
                send_error("Kuota kelas \"{$cls['nama_kelas']}\" sudah penuh ({$cls['kuota_maksimal']} peserta).", 422);
            }
        }

        if ($existingPeserta && $existingPeserta['id_kelas'] !== $classId) send_error('Pendaftaran sudah memiliki penempatan. Perpindahan memerlukan prosedur transfer riwayat.', 422);
        if ($existingPeserta) {
            // Jika pindah kelas, kosongkan id_kelompok agar tidak menunjuk ke kelompok dari kelas lama
            $upd = $pdo->prepare("
                UPDATE `peserta_kelas`
                SET `id_kelas` = ?,
                    `id_kelompok` = CASE WHEN `id_kelas` = ? THEN `id_kelompok` ELSE NULL END,
                    `diplot_oleh` = ?,
                    `tgl_masuk_kelas` = NOW()
                WHERE `id_peserta` = ?
            ");
            $upd->execute([$classId, $classId, $me['id'], $existingPeserta['id_peserta']]);
        } else {
            $newPesertaId = 'pst-' . time() . '-' . random_int(100, 999);
            $ins = $pdo->prepare("
                INSERT INTO `peserta_kelas` (`id_peserta`, `id_pendaftaran`, `id_kelas`, `id_kelompok`, `diplot_oleh`, `tgl_masuk_kelas`, `status_kelulusan`)
                VALUES (?, ?, ?, NULL, ?, NOW(), 'aktif')
            ");
            $ins->execute([$newPesertaId, $reg['id_pendaftaran'], $classId, $me['id']]);
        }

        $pdo->commit();
        send_json([
            'ok' => true,
            'message' => "Mahasiswa berhasil ditempatkan ke kelas \"{$cls['nama_kelas']}\".",
            'data' => data_for_user($pdo, $me),
        ]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        send_error('Gagal menempatkan mahasiswa ke kelas: ' . $e->getMessage(), 500);
    }
}

// 5. Pembagian Peserta Kelas ke Kelompok Diskusi (Mentor & Koordinator, dengan Validasi Kelas & Kuota Kelompok)
if ($action === 'assign_group') {
    $me = require_roles($pdo, ['mentor', 'koordinator']);
    $userId = trim((string) ($body['userId'] ?? ''));
    $groupId = trim((string) ($body['groupId'] ?? ''));

    if ($userId === '') {
        send_error('ID mahasiswa tidak valid.', 422);
    }

    $pdo->beginTransaction();
    try {
        $pstStmt = $pdo->prepare("
            SELECT pk.`id_peserta`, pk.`id_kelas`, pk.`id_kelompok`
            FROM `peserta_kelas` pk
            INNER JOIN `pendaftaran_mhs` pm ON pm.`id_pendaftaran` = pk.`id_pendaftaran`
            WHERE pm.`id_user` = ? AND pm.`id_periode` = ?
            FOR UPDATE
        ");
        $pstStmt->execute([$userId, $defaultPeriodeId]);
        $peserta = $pstStmt->fetch();

        if (!$peserta) {
            $pdo->rollBack();
            send_error('Mahasiswa belum ditempatkan ke dalam kelas oleh Koordinator.', 422);
        }

        // Validasi hak akses Mentor: hanya boleh mengelola kelompok pada kelas yang ditugaskan kepadanya
        assert_mentor_owns_class($pdo, $me, (string) $peserta['id_kelas']);

        if ($groupId === '') {
            $upd = $pdo->prepare("
                UPDATE `peserta_kelas`
                SET `id_kelompok` = NULL,
                    `kelompok_ditetapkan_oleh` = ?,
                    `tgl_penempatan_kelompok` = NOW()
                WHERE `id_peserta` = ?
            ");
            $upd->execute([$me['id'], $peserta['id_peserta']]);
            $pdo->commit();
            send_json([
                'ok' => true,
                'message' => 'Peserta dikeluarkan dari kelompok diskusi.',
                'data' => data_for_user($pdo, $me),
            ]);
        }

        // Lock kelompok_diskusi dan pastikan id_kelompok milik id_kelas yang sama
        $grpStmt = $pdo->prepare('SELECT `id_kelompok`, `id_kelas`, `nama_kelompok`, `kuota_kelompok` FROM `kelompok_diskusi` WHERE `id_kelompok` = ? FOR UPDATE');
        $grpStmt->execute([$groupId]);
        $grp = $grpStmt->fetch();

        if (!$grp) {
            $pdo->rollBack();
            send_error('Kelompok diskusi tidak ditemukan.', 404);
        }

        if ($grp['id_kelas'] !== $peserta['id_kelas']) {
            $pdo->rollBack();
            send_error('Integritas kelompok ditolak: Kelompok diskusi harus berasal dari kelas yang sama dengan kelas peserta.', 422);
        }

        if ($peserta['id_kelompok'] !== $groupId) {
            $cntStmt = $pdo->prepare('SELECT COUNT(*) FROM `peserta_kelas` WHERE `id_kelompok` = ? FOR UPDATE');
            $cntStmt->execute([$groupId]);
            $memberCount = (int) $cntStmt->fetchColumn();

            if ($memberCount >= (int) $grp['kuota_kelompok']) {
                $pdo->rollBack();
                send_error("Kuota kelompok \"{$grp['nama_kelompok']}\" sudah penuh ({$grp['kuota_kelompok']} peserta).", 422);
            }
        }

        $upd = $pdo->prepare("
            UPDATE `peserta_kelas`
            SET `id_kelompok` = ?,
                `kelompok_ditetapkan_oleh` = ?,
                `tgl_penempatan_kelompok` = NOW()
            WHERE `id_peserta` = ?
        ");
        $upd->execute([$groupId, $me['id'], $peserta['id_peserta']]);

        $pdo->commit();
        send_json([
            'ok' => true,
            'message' => "Peserta berhasil ditempatkan ke \"{$grp['nama_kelompok']}\".",
            'data' => data_for_user($pdo, $me),
        ]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        send_error('Gagal menetapkan kelompok diskusi: ' . $e->getMessage(), 500);
    }
}

send_error('Tindakan tidak dikenali.', 404);
