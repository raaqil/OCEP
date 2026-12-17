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
    send_error('Kategori berkas tidak valid.', 422);
}

// Otorisasi berdasarkan jenis berkas:
if ($folder === 'xlsx_absensi') {
    $me = require_roles($pdo, ['mentor', 'koordinator']);
} elseif (in_array($folder, ['materi', 'template', 'dokumen'], true)) {
    // Sesuai spesifikasi: hanya Koordinator yang mengunggah materi utama & dokumen template
    $me = require_roles($pdo, ['koordinator']);
} else {
    $me = require_roles($pdo, ['mahasiswa']);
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

if ($folder === 'xlsx_absensi') {
    if ($ext !== 'xlsx') send_error('Gunakan format .xlsx.', 422);
    $rows = parse_xlsx_file($tmpPath);
    if (count($rows) < 2 || count($rows) > 5001) send_error('Excel harus berisi 1?5000 baris data.', 422);
    send_json(['ok' => true, 'rows' => $rows]);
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

    ],
    'ppt' => ['application/vnd.ms-powerpoint', 'application/octet-stream'],
    'pptx' => [
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/zip',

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

if (!is_dir($baseDir . '/.owners')) mkdir($baseDir . '/.owners', 0755, true);
file_put_contents($baseDir . '/.owners/' . $storedName, $me['id'], LOCK_EX);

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
