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

// 1. Verifikasi Berkas Administrasi Pendaftaran (HANYA Koordinator)
if ($action === 'verify') {
    $me = require_roles($pdo, ['koordinator']);
    $userId = trim((string) ($body['userId'] ?? ''));
    $rawStatus = trim((string) ($body['status'] ?? ''));
    $catatan = trim((string) ($body['note'] ?? $body['catatan'] ?? ''));

    $statusCode = parse_verif_code($rawStatus);
    if ($userId === '') {
        send_error('ID mahasiswa wajib disertakan.', 422);
    }

    $stmt = $pdo->prepare("
        SELECT `id_pendaftaran`, `status_pengajuan`, `status_verif_admin`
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

    $seleksiCode = parse_seleksi_code($rawStatus);
    if ($userId === '') {
        send_error('ID mahasiswa wajib disertakan.', 422);
    }

    $stmt = $pdo->prepare("
        SELECT `id_pendaftaran`, `status_verif_admin`, `sumber_pendaftaran`
        FROM `pendaftaran_mhs`
        WHERE `id_user` = ? AND `id_periode` = ?
        LIMIT 1
    ");
    $stmt->execute([$userId, $defaultPeriodeId]);
    $reg = $stmt->fetch();

    if (!$reg) {
        send_error('Data pendaftaran mahasiswa tidak ditemukan.', 404);
    }

    if ($reg['status_verif_admin'] !== 'valid' && $reg['sumber_pendaftaran'] !== 'diinput_kaprodi') {
        send_error('Kaprodi hanya dapat menyeleksi pendaftar yang berkas administrasinya sudah dinyatakan VALID oleh Koordinator.', 422);
    }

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

    $kelulusanCode = parse_kelulusan_code($rawStatus);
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
            SELECT `id_pendaftaran`, `id_periode`, `status_verif_admin`, `status_seleksi_prodi`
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

        if ($classId === '') {
            $del = $pdo->prepare('DELETE FROM `peserta_kelas` WHERE `id_pendaftaran` = ?');
            $del->execute([$reg['id_pendaftaran']]);
            $pdo->commit();
            send_json([
                'ok' => true,
                'message' => 'Mahasiswa dikeluarkan dari penempatan kelas.',
                'data' => data_for_user($pdo, $me),
            ]);
        }

        // Aturan Bisnis: Penempatan ke peserta_kelas hanya boleh untuk status_verif_admin = 'valid' DAN status_seleksi_prodi = 'lolos'
        if ($reg['status_verif_admin'] !== 'valid' || $reg['status_seleksi_prodi'] !== 'lolos') {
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

// 6. Kaprodi Menginput Calon Mahasiswa Rekomendasi Prodi secara Manual (sumber_pendaftaran = 'diinput_kaprodi')
if ($action === 'add_candidate') {
    $me = require_roles($pdo, ['kaprodi']);
    $nim = trim((string) ($body['nim'] ?? ''));
    $name = trim((string) ($body['name'] ?? ''));
    $email = trim((string) ($body['email'] ?? ''));
    $phone = trim((string) ($body['phone'] ?? ''));
    $dosenPa = trim((string) ($body['dosenPa'] ?? ''));
    $rawSelection = trim((string) ($body['selectionStatus'] ?? 'lolos'));
    $seleksiCode = parse_seleksi_code($rawSelection);
    $catatanSeleksi = trim((string) ($body['note'] ?? 'Direkomendasikan langsung oleh Ketua Program Studi.'));

    if ($nim === '' || $name === '' || $email === '') {
        send_error('NIM, Nama Lengkap, dan Email Kampus calon mahasiswa wajib diisi.', 422);
    }

    $dup = $pdo->prepare("
        SELECT u.`id_user`
        FROM `users` u
        LEFT JOIN `pendaftaran_mhs` pm ON pm.`id_user` = u.`id_user`
        WHERE LOWER(u.`email`) = LOWER(?) OR LOWER(COALESCE(pm.`nim`, '')) = LOWER(?)
        LIMIT 1
    ");
    $dup->execute([$email, $nim]);
    if ($dup->fetchColumn()) {
        send_error("Mahasiswa dengan NIM $nim atau Email $email sudah terdaftar.", 409);
    }

    $newUserId = 'u-mhs-kpd-' . time() . '-' . random_int(100, 999);
    $newRegId = 'reg-kpd-' . time() . '-' . random_int(100, 999);
    $suffix = str_pad(substr($nim, -4), 4, '0', STR_PAD_LEFT);
    $regNumber = 'OCEP/2026/B1/' . $suffix;
    $today = date('Y-m-d');
    $hashedPassword = password_hash('password123', PASSWORD_BCRYPT);
    $mhsRoleId = get_role_id($pdo, 'mahasiswa');

    $pdo->beginTransaction();
    try {
        $insUser = $pdo->prepare("
            INSERT INTO `users` (`id_user`, `id_role`, `kode_identitas`, `nama_lengkap`, `email`, `password`, `no_telp`, `is_active`)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1)
        ");
        $insUser->execute([$newUserId, $mhsRoleId, $nim, $name, $email, $hashedPassword, $phone]);

        $insReg = $pdo->prepare("
            INSERT INTO `pendaftaran_mhs` (
                `id_pendaftaran`, `id_user`, `id_periode`, `no_registrasi`, `nim`, `nama_dosen_pa`,
                `file_ktm`, `file_jadwal`, `id_template_komitmen`, `file_komitmen`, `pernyataan_komitmen`,
                `status_pengajuan`, `sumber_pendaftaran`, `diinput_oleh`,
                `status_verif_admin`, `status_seleksi_prodi`, `id_kaprodi_seleksi`, `catatan_seleksi_prodi`, `tgl_seleksi_prodi`, `tgl_daftar`
            ) VALUES (
                ?, ?, ?, ?, ?, ?,
                ?, ?, 'tpl-1', ?, 'Rekomendasi Program Studi untuk mengikuti program OCEP.',
                'diajukan', 'diinput_kaprodi', ?,
                'menunggu', ?, ?, ?, NOW(), ?
            )
        ");
        $insReg->execute([
            $newRegId, $newUserId, $defaultPeriodeId, $regNumber, $nim, $dosenPa ?: 'Dosen PA Prodi',
            "KTM_{$nim}_RekomendasiProdi.pdf",
            "Jadwal_{$nim}_RekomendasiProdi.pdf",
            "Komitmen_{$nim}_RekomendasiProdi.pdf",
            $me['id'],
            $seleksiCode,
            $me['id'],
            $catatanSeleksi,
            $today,
        ]);

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        send_error('Gagal menyimpan kandidat rekomendasi Kaprodi: ' . $e->getMessage(), 500);
    }

    send_json([
        'ok' => true,
        'message' => "Calon mahasiswa \"$name\" berhasil diinput sebagai rekomendasi Kaprodi.",
        'data' => data_for_user($pdo, $me),
    ], 201);
}

// 7. Mahasiswa Mengubah Profil yang Diizinkan
if ($action === 'update_profile') {
    $me = require_roles($pdo, ['mahasiswa']);
    $name = trim((string) ($body['name'] ?? ''));
    $email = trim((string) ($body['email'] ?? ''));
    $phone = trim((string) ($body['phone'] ?? ''));
    $dosenPa = trim((string) ($body['dosenPa'] ?? ''));

    if ($name === '' || $email === '') {
        send_error('Nama lengkap dan email wajib diisi.', 422);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        send_error('Format email tidak valid.', 422);
    }

    $pdo->beginTransaction();
    try {
        $updUser = $pdo->prepare('UPDATE `users` SET `nama_lengkap` = ?, `email` = ?, `no_telp` = ? WHERE `id_user` = ?');
        $updUser->execute([$name, $email, $phone, $me['id']]);

        $updReg = $pdo->prepare('UPDATE `pendaftaran_mhs` SET `nama_dosen_pa` = ? WHERE `id_user` = ? AND `id_periode` = ?');
        $updReg->execute([$dosenPa, $me['id'], $defaultPeriodeId]);

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        send_error('Gagal memperbarui profil: ' . $e->getMessage(), 500);
    }

    $updatedMe = session_user($pdo);
    send_json([
        'ok' => true,
        'message' => 'Profil mahasiswa berhasil diperbarui.',
        'user' => $updatedMe,
        'data' => data_for_user($pdo, $updatedMe),
    ]);
}

// 8. Mahasiswa Mengunggah Ulang Berkas / Mengajukan Pendaftaran Multi-Periode (Resubmit dari Revisi -> Menunggu)
if ($action === 'update_document' || $action === 'submit_registration') {
    $me = require_roles($pdo, ['mahasiswa']);

    $regStmt = $pdo->prepare("
        SELECT * FROM `pendaftaran_mhs`
        WHERE `id_user` = ? AND `id_periode` = ?
        LIMIT 1
    ");
    $regStmt->execute([$me['id'], $defaultPeriodeId]);
    $reg = $regStmt->fetch();

    if ($action === 'submit_registration') {
        $nextStatusPengajuan = strtolower(trim((string) ($body['statusPengajuan'] ?? 'diajukan')));
        if (!in_array($nextStatusPengajuan, ['draft', 'diajukan'], true)) {
            $nextStatusPengajuan = 'diajukan';
        }
        $statement = trim((string) ($body['statement'] ?? ($reg['pernyataan_komitmen'] ?? 'Saya berkomitmen mengikuti seluruh rangkaian kegiatan OCEP hingga selesai.')));
        $nimInput = trim((string) ($body['nim'] ?? ($reg['nim'] ?? $me['nim'])));
        $dosenPaInput = trim((string) ($body['dosenPa'] ?? ($reg['nama_dosen_pa'] ?? $me['dosenPa'] ?? '-')));

        if (!$reg) {
            // Pendaftaran multi-periode baru untuk periode yang dipilih mahasiswa
            $prdCheck = $pdo->prepare('SELECT `status_periode` FROM `periode_ocep` WHERE `id_periode` = ? LIMIT 1');
            $prdCheck->execute([$defaultPeriodeId]);
            $prdStatus = $prdCheck->fetchColumn();
            if (!$prdStatus) {
                send_error('Periode OCEP yang dipilih tidak ditemukan.', 404);
            }
            if (!in_array($prdStatus, ['pendaftaran', 'berjalan'], true)) {
                send_error('Periode OCEP yang dipilih sedang tidak membuka pendaftaran.', 422);
            }

            $newRegId = 'reg-mhs-' . time() . '-' . random_int(100, 999);
            $suffix = str_pad(substr($nimInput ?: '0000', -4), 4, '0', STR_PAD_LEFT);
            $regNumber = 'OCEP/' . date('Y') . '/' . strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $defaultPeriodeId), -2)) . '/' . $suffix;
            $ins = $pdo->prepare("
                INSERT INTO `pendaftaran_mhs` (
                    `id_pendaftaran`, `id_user`, `id_periode`, `no_registrasi`, `nim`, `nama_dosen_pa`,
                    `file_ktm`, `file_jadwal`, `id_template_komitmen`, `file_komitmen`, `pernyataan_komitmen`,
                    `status_pengajuan`, `sumber_pendaftaran`, `diinput_oleh`,
                    `status_verif_admin`, `status_seleksi_prodi`, `tgl_daftar`
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'tpl-1', ?, ?, ?, 'mandiri', ?, 'menunggu', 'menunggu', ?)
            ");
            $ins->execute([
                $newRegId, $me['id'], $defaultPeriodeId, $regNumber, $nimInput, $dosenPaInput,
                "KTM_{$nimInput}.pdf", "Jadwal_{$nimInput}.pdf", "Komitmen_{$nimInput}.pdf",
                $statement, $nextStatusPengajuan, $me['id'], date('Y-m-d'),
            ]);
        } else {
            // Aturan Bisnis: Jika status_verif_admin sebelumnya 'revisi' dan mahasiswa mengirim ulang, kembalikan ke 'menunggu'
            $nextVerifStatus = $reg['status_verif_admin'];
            if ($nextStatusPengajuan === 'diajukan' && $reg['status_verif_admin'] === 'revisi') {
                $nextVerifStatus = 'menunggu';
            }

            $upd = $pdo->prepare("
                UPDATE `pendaftaran_mhs`
                SET `status_pengajuan` = ?,
                    `pernyataan_komitmen` = ?,
                    `status_verif_admin` = ?
                WHERE `id_pendaftaran` = ?
            ");
            $upd->execute([$nextStatusPengajuan, $statement, $nextVerifStatus, $reg['id_pendaftaran']]);
        }

        $updatedMe = session_user($pdo);
        send_json([
            'ok' => true,
            'message' => $nextStatusPengajuan === 'diajukan'
                ? 'Formulir pendaftaran berhasil diajukan untuk diverifikasi Koordinator.'
                : 'Formulir pendaftaran disimpan sebagai Draft.',
            'user' => $updatedMe,
            'data' => data_for_user($pdo, $updatedMe),
        ]);
    }

    if (!$reg) {
        send_error('Data pendaftaran pada periode ini tidak ditemukan. Simpan Draft terlebih dahulu.', 404);
    }

    $docType = strtolower(trim((string) ($body['docType'] ?? '')));
    $docPayload = is_array($body['document'] ?? null) ? $body['document'] : [];

    if (!in_array($docType, ['ktm', 'jadwal', 'komitmen'], true) || empty($docPayload['name'])) {
        send_error('Tipe dokumen atau berkas tidak valid.', 422);
    }

    $colMap = [
        'ktm' => 'file_ktm',
        'jadwal' => 'file_jadwal',
        'komitmen' => 'file_komitmen',
    ];
    $col = $colMap[$docType];
    $cleanFileName = basename((string) $docPayload['name']);

    // Pertahankan status_pengajuan (jangan mengubah 'draft' menjadi 'diajukan' hanya karena upload file)
    $currentPengajuan = $reg['status_pengajuan'];
    $nextVerif = ($currentPengajuan === 'diajukan' && $reg['status_verif_admin'] === 'revisi')
        ? 'menunggu'
        : $reg['status_verif_admin'];

    $sql = "UPDATE `pendaftaran_mhs` SET `$col` = ?, `status_verif_admin` = ?";
    $params = [$cleanFileName, $nextVerif];

    if ($docType === 'komitmen' && isset($docPayload['statement']) && trim((string) $docPayload['statement']) !== '') {
        $sql .= ", `pernyataan_komitmen` = ?";
        $params[] = trim((string) $docPayload['statement']);
    }
    $sql .= " WHERE `id_pendaftaran` = ?";
    $params[] = $reg['id_pendaftaran'];

    $pdo->prepare($sql)->execute($params);

    $updatedMe = session_user($pdo);
    send_json([
        'ok' => true,
        'message' => ($currentPengajuan === 'diajukan' && $reg['status_verif_admin'] === 'revisi')
            ? "Berkas " . strtoupper($docType) . " berhasil dikirim ulang. Status verifikasi kembali menjadi Menunggu Verifikasi."
            : "Berkas " . strtoupper($docType) . " berhasil diunggah.",
        'user' => $updatedMe,
        'data' => data_for_user($pdo, $updatedMe),
    ]);
}

send_error('Action tidak dikenali pada endpoint students.', 400);
