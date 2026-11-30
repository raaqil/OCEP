<?php
/**
 * Endpoint Otorisasi Berkas Privat (KTM, Jadwal Kuliah, Surat Komitmen, Materi & Template)
 * Melindungi berkas mahasiswa dari akses publik tanpa otorisasi role terkait.
 */
require_once __DIR__ . '/_bootstrap.php';

$pdo = get_pdo();
$me = require_auth($pdo);

$folder = strtolower(trim((string) ($_GET['folder'] ?? '')));
$file = basename(trim((string) ($_GET['file'] ?? '')));
$ownerId = trim((string) ($_GET['owner'] ?? ''));

$allowedFolders = ['ktm', 'jadwal', 'komitmen', 'materi', 'template', 'dokumen'];
if (!in_array($folder, $allowedFolders, true) || $file === '') {
    send_error('Parameter berkas tidak valid.', 400);
}

// Otorisasi ketat untuk berkas privat pendaftaran mahasiswa (ktm, jadwal, komitmen)
if (in_array($folder, ['ktm', 'jadwal', 'komitmen'], true)) {
    $role = $me['role'];
    if ($role === 'mentor') {
        send_error('Mentor tidak memiliki akses ke dokumen administrasi pribadi mahasiswa.', 403);
    }
    if ($role === 'mahasiswa') {
        // Mahasiswa hanya boleh mengakses berkas miliknya sendiri
        if ($ownerId !== '' && $ownerId !== $me['id']) {
            send_error('Anda dilarang mengakses berkas milik mahasiswa lain.', 403);
        }
        $colMap = [
            'ktm' => 'file_ktm',
            'jadwal' => 'file_jadwal',
            'komitmen' => 'file_komitmen',
        ];
        $col = $colMap[$folder];
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM `pendaftaran_mhs` WHERE `id_user` = ? AND `$col` LIKE ?");
        $stmt->execute([$me['id'], '%' . $file]);
        if ((int) $stmt->fetchColumn() === 0 && strpos($file, $me['nim']) === false) {
            send_error('Berkas tidak ditemukan pada data pendaftaran Anda.', 403);
        }
    }
}

$physicalPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . $folder . DIRECTORY_SEPARATOR . $file;

if (!is_file($physicalPath)) {
    // Jika berkas merupakan data seed/simulasi yang belum memiliki file biner fisik, hasilkan dokumen resmi on-the-fly
    header('Content-Type: text/plain; charset=utf-8');
    header('Content-Disposition: inline; filename="' . addslashes($file) . '.txt"');
    echo "=================================================================\n";
    echo "DOKUMEN TEROTORISASI PORTAL SIAKAD OCEP - UNIVERSITAS BUDI LUHUR\n";
    echo "=================================================================\n";
    echo "Kategori Storage : " . strtoupper($folder) . " (Private Storage)\n";
    echo "Nama Berkas      : " . $file . "\n";
    echo "Diakses Oleh     : " . $me['name'] . " (" . strtoupper($me['role']) . ")\n";
    echo "Waktu Akses      : " . date('Y-m-d H:i:s') . " WIB\n";
    echo "-----------------------------------------------------------------\n";
    echo "Dokumen ini dilindungi oleh sistem kontrol akses berbasis peran (RBAC).\n";
    exit;
}

$ext = strtolower(pathinfo($physicalPath, PATHINFO_EXTENSION));
$mimeMap = [
    'pdf' => 'application/pdf',
    'jpg' => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'png' => 'image/png',
    'webp' => 'image/webp',
    'doc' => 'application/msword',
    'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'ppt' => 'application/vnd.ms-powerpoint',
    'pptx' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
$mime = $mimeMap[$ext] ?? 'application/octet-stream';
$disposition = in_array($ext, ['pdf', 'jpg', 'jpeg', 'png', 'webp'], true) && empty($_GET['download']) ? 'inline' : 'attachment';

header('Content-Type: ' . $mime);
header('Content-Length: ' . filesize($physicalPath));
header('Content-Disposition: ' . $disposition . '; filename="' . addslashes($file) . '"');
header('X-Content-Type-Options: nosniff');
readfile($physicalPath);
exit;
