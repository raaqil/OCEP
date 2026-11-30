<?php
require_once __DIR__ . '/_bootstrap.php';
require_once __DIR__ . '/_xlsx.php';

$pdo = get_pdo();
require_csrf_header();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    send_error('Metode HTTP tidak diizinkan.', 405);
}

$folder = isset($_POST['folder']) ? preg_replace('/[^a-zA-Z0-9_-]/', '', $_POST['folder']) : 'dokumen';
$allowedFolders = ['ktm', 'jadwal', 'komitmen', 'materi', 'template', 'dokumen', 'xlsx_absensi'];
if (!in_array($folder, $allowedFolders, true)) {
    $folder = 'dokumen';
}

// Otorisasi berdasarkan jenis berkas:
if ($folder === 'xlsx_absensi') {
    $me = require_roles($pdo, ['mentor', 'koordinator']);
} elseif (in_array($folder, ['materi', 'template', 'dokumen'], true)) {
    // Sesuai spesifikasi: hanya Koordinator yang mengunggah materi utama & dokumen template
    $me = require_roles($pdo, ['koordinator']);
} else {
    $me = session_user($pdo);
}

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    send_error('Tidak ada berkas yang diunggah atau terjadi kesalahan unggah.', 400);
}

$file = $_FILES['file'];
$originalName = basename((string) $file['name']);
$fileSize = (int) $file['size'];
$tmpPath = $file['tmp_name'];

if ($fileSize <= 0 || $fileSize > 10 * 1024 * 1024) {
    send_error('Ukuran berkas tidak valid atau melebihi batas maksimal 10MB.', 422);
}

$ext = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));

// Handler khusus: Upload & Import langsung file Excel Absensi (.xlsx) oleh Mentor / Koordinator
if ($folder === 'xlsx_absensi') {
    if ($ext !== 'xlsx') {
        send_error('Format berkas absensi wajib berupa Excel (.xlsx).', 422);
    }

    $rawRows = parse_xlsx_file($tmpPath);
    if (count($rawRows) < 2) {
        send_error('Berkas Excel (.xlsx) kosong atau tidak memiliki baris data di bawah header.', 422);
    }

    $defaultSession = trim((string) ($_POST['defaultSession'] ?? 'Pertemuan 1'));
    $defaultDate = trim((string) ($_POST['defaultDate'] ?? date('Y-m-d')));
    $filterClassId = trim((string) ($_POST['classId'] ?? 'all'));
    $activePeriode = get_active_periode($pdo);
    $defaultPeriodeId = $activePeriode['id_periode'];

    if ($filterClassId !== '' && $filterClassId !== 'all') {
        assert_mentor_owns_class($pdo, $me, $filterClassId);
    }

    // Deteksi posisi kolom dari baris header (baris ke-1)
    $header = array_map(fn($h) => strtolower(trim((string) $h)), $rawRows[0]);
    $colNim = -1;
    $colSession = -1;
    $colDate = -1;
    $colStatus = -1;
    $colNote = -1;

    foreach ($header as $idx => $hName) {
        if ($colNim < 0 && strpos($hName, 'nim') !== false) $colNim = $idx;
        elseif ($colSession < 0 && (strpos($hName, 'pertemuan') !== false || strpos($hName, 'sesi') !== false)) $colSession = $idx;
        elseif ($colDate < 0 && (strpos($hName, 'tanggal') !== false || strpos($hName, 'date') !== false)) $colDate = $idx;
        elseif ($colStatus < 0 && (strpos($hName, 'status') !== false || strpos($hName, 'kehadiran') !== false)) $colStatus = $idx;
        elseif ($colNote < 0 && (strpos($hName, 'catatan') !== false || strpos($hName, 'evaluasi') !== false || strpos($hName, 'note') !== false)) $colNote = $idx;
    }

    if ($colNim < 0 || $colStatus < 0) {
        send_error('Format kolom file .xlsx tidak sesuai: wajib memiliki header kolom "NIM" dan "Status Kehadiran". Gunakan file hasil Export Absensi (.xlsx) sebagai template.', 422);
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
    $chkPrt = $pdo->prepare('SELECT `id_pertemuan` FROM `pertemuan` WHERE `id_kelas` = ? AND `pertemuan_ke` = ? LIMIT 1');
    $insPrt = $pdo->prepare("INSERT INTO `pertemuan` (`id_pertemuan`, `id_kelas`, `pertemuan_ke`, `judul_materi`, `file_materi`, `link_zoom_sesi`, `tanggal_pertemuan`) VALUES (?, ?, ?, ?, '', '', ?)");
    $chkAbs = $pdo->prepare('SELECT `id_absensi` FROM `absensi` WHERE `id_pertemuan` = ? AND `id_peserta` = ? LIMIT 1');
    $updAbs = $pdo->prepare('UPDATE `absensi` SET `status_kehadiran` = ?, `waktu_absen` = NOW(), `diinput_oleh` = ?, `catatan_evaluasi` = ? WHERE `id_absensi` = ?');
    $insAbs = $pdo->prepare('INSERT INTO `absensi` (`id_absensi`, `id_pertemuan`, `id_peserta`, `status_kehadiran`, `waktu_absen`, `diinput_oleh`, `catatan_evaluasi`) VALUES (?, ?, ?, ?, NOW(), ?, ?)');

    $pdo->beginTransaction();
    try {
        for ($i = 1; $i < count($rawRows); $i++) {
            $r = $rawRows[$i];
            $rowNum = $i + 1;
            $nim = trim((string) ($r[$colNim] ?? ''));
            if ($nim === '') {
                continue;
            }

            $sessionVal = ($colSession >= 0 ? trim((string) ($r[$colSession] ?? '')) : '') ?: $defaultSession;
            $pertemuanKe = 1;
            if (preg_match('/(\d+)/', $sessionVal, $m)) {
                $pertemuanKe = max(1, (int) $m[1]);
            }

            $dupKey = strtolower($nim) . '#' . $pertemuanKe;
            if (isset($seenKeys[$dupKey])) {
                $errors[] = "Baris $rowNum: Duplikasi NIM $nim pada Pertemuan $pertemuanKe.";
                continue;
            }
            $seenKeys[$dupKey] = true;

            $findPeserta->execute([$nim, $defaultPeriodeId]);
            $peserta = $findPeserta->fetch();
            if (!$peserta) {
                $errors[] = "Baris $rowNum: NIM $nim tidak ditemukan sebagai peserta kelas aktif.";
                continue;
            }
            if ($me['role'] === 'mentor' && $peserta['id_mentor'] !== $me['id']) {
                $errors[] = "Baris $rowNum: NIM $nim bukan peserta kelas yang ditugaskan kepada Anda.";
                continue;
            }
            if ($filterClassId !== '' && $filterClassId !== 'all' && $peserta['id_kelas'] !== $filterClassId) {
                $errors[] = "Baris $rowNum: NIM $nim tidak berada pada kelas yang dipilih.";
                continue;
            }

            $rawSt = strtolower(trim((string) ($r[$colStatus] ?? '')));
            if (!in_array($rawSt, $validStatuses, true)) {
                $errors[] = "Baris $rowNum: Status '$rawSt' tidak valid (harus Hadir/Izin/Sakit/Alpa).";
                continue;
            }

            $dateVal = ($colDate >= 0 ? trim((string) ($r[$colDate] ?? '')) : '') ?: $defaultDate;
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateVal)) {
                $dateVal = $defaultDate;
            }
            $noteVal = $colNote >= 0 ? trim((string) ($r[$colNote] ?? '')) : '';

            $chkPrt->execute([$peserta['id_kelas'], $pertemuanKe]);
            $pertemuanId = $chkPrt->fetchColumn();
            if (!$pertemuanId) {
                $pertemuanId = 'prt-' . preg_replace('/[^A-Za-z0-9]/', '', $peserta['id_kelas']) . '-' . $pertemuanKe;
                $insPrt->execute([$pertemuanId, $peserta['id_kelas'], $pertemuanKe, "Pertemuan $pertemuanKe", $dateVal]);
            }

            $chkAbs->execute([$pertemuanId, $peserta['id_peserta']]);
            $existingId = $chkAbs->fetchColumn();
            if ($existingId) {
                $updAbs->execute([$rawSt, $me['id'], $noteVal, $existingId]);
            } else {
                $absId = 'abs-' . time() . '-' . $i . '-' . random_int(100, 999);
                $insAbs->execute([$absId, $pertemuanId, $peserta['id_peserta'], $rawSt, $me['id'], $noteVal]);
            }
            $imported++;
        }

        if ($imported === 0 && !empty($errors)) {
            $pdo->rollBack();
            send_error('Gagal mengimpor file .xlsx: ' . implode(' | ', array_slice($errors, 0, 3)), 422);
        }

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        send_error('Terjadi kesalahan saat memproses file Excel (.xlsx): ' . $e->getMessage(), 500);
    }

    $msg = "Berhasil mengimpor $imported baris rekap absensi dari file Excel (.xlsx)!";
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

// Validasi ekstensi dan MIME untuk berkas dokumen/materi/ktm/jadwal/komitmen
$allowedExtensions = [
    'pdf' => ['application/pdf'],
    'jpg' => ['image/jpeg'],
    'jpeg' => ['image/jpeg'],
    'png' => ['image/png'],
    'webp' => ['image/webp'],
    'doc' => ['application/msword', 'application/octet-stream'],
    'docx' => [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/zip',
        'application/octet-stream',
    ],
    'ppt' => ['application/vnd.ms-powerpoint', 'application/octet-stream'],
    'pptx' => [
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/zip',
        'application/octet-stream',
    ],
];

if (!isset($allowedExtensions[$ext])) {
    send_error('Ekstensi berkas tidak diizinkan. Gunakan PDF, JPG, PNG, DOCX, atau PPTX.', 422);
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$detectedMime = $finfo->file($tmpPath);
if ($detectedMime && !in_array($detectedMime, $allowedExtensions[$ext], true)) {
    send_error("Tipe konten berkas ($detectedMime) tidak sesuai dengan ekstensi .$ext.", 422);
}

$baseDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . $folder;
if (!is_dir($baseDir)) {
    mkdir($baseDir, 0755, true);
}

$safeBase = preg_replace('/[^a-zA-Z0-9._-]/', '_', pathinfo($originalName, PATHINFO_FILENAME));
$safeBase = substr($safeBase, 0, 70) ?: 'berkas';
$storedName = time() . '_' . bin2hex(random_bytes(4)) . '_' . $safeBase . '.' . $ext;
$targetPath = $baseDir . DIRECTORY_SEPARATOR . $storedName;

if (!move_uploaded_file($tmpPath, $targetPath)) {
    send_error('Gagal menyimpan berkas di server.', 500);
}

$sizeKb = max(1, (int) round($fileSize / 1024)) . ' KB';
$ownerParam = $me['id'] ?? '';
$protectedUrl = './api/file.php?folder=' . rawurlencode($folder)
    . '&file=' . rawurlencode($storedName)
    . ($ownerParam !== '' ? '&owner=' . rawurlencode($ownerParam) : '');

send_json([
    'ok' => true,
    'fileName' => $storedName,
    'originalName' => $originalName,
    'fileUrl' => $protectedUrl,
    'size' => $sizeKb,
    'uploadedAt' => date('Y-m-d'),
]);
