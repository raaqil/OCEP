<?php
require_once __DIR__ . '/_bootstrap.php';
$pdo = get_pdo();
$me = require_auth($pdo);
$folder = (string) ($_GET['folder'] ?? '');
$file = (string) ($_GET['file'] ?? '');
if ($file === '' || basename($file) !== $file || str_contains($file, '\\')) send_error('Berkas tidak valid.', 422);
$allowed = false;
if (in_array($folder, ['ktm', 'jadwal', 'komitmen'], true)) {
    $col = ['ktm' => 'file_ktm', 'jadwal' => 'file_jadwal', 'komitmen' => 'file_komitmen'][$folder];
    $stmt = $pdo->prepare("SELECT id_user,id_periode,diinput_oleh,id_kaprodi_penanggung_jawab FROM pendaftaran_mhs WHERE `$col`=?");
    $stmt->execute([$file]);
    foreach ($stmt->fetchAll() as $r) {
        if ($me['role'] === 'koordinator' || ($me['role'] === 'mahasiswa' && $r['id_user'] === $me['id']) || ($me['role'] === 'kaprodi' && ($r['id_kaprodi_penanggung_jawab'] ?? $r['diinput_oleh']) === $me['id'])) $allowed = true;
    }
} elseif ($folder === 'materi') {
    $stmt = $pdo->prepare('SELECT id_kelas FROM materi WHERE file_path=?');
    $stmt->execute([$file]);
    foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $classId) {
        if ($me['role'] === 'koordinator') $allowed = true;
        if ($me['role'] === 'mentor' && scalar_query($pdo, 'SELECT 1 FROM kelas WHERE id_kelas=? AND id_mentor=?', [$classId, $me['id']])) $allowed = true;
        if ($me['role'] === 'mahasiswa' && scalar_query($pdo, 'SELECT 1 FROM peserta_kelas pk JOIN pendaftaran_mhs pm ON pm.id_pendaftaran=pk.id_pendaftaran WHERE pk.id_kelas=? AND pm.id_user=?', [$classId, $me['id']])) $allowed = true;
    }
} elseif ($folder === 'template') {
    $allowed = (bool) scalar_query($pdo, 'SELECT 1 FROM dokumen_template WHERE file_path=? AND (is_active=1 OR ?=\'koordinator\')', [$file, $me['role']]);
}
if (!$allowed) send_error('Anda tidak memiliki akses ke berkas ini.', 403);
$path = dirname(__DIR__) . '/uploads/' . $folder . '/' . $file;
if (!is_file($path)) send_error('Berkas fisik belum tersedia. Hubungi pengelola.', 404);
$mime = (new finfo(FILEINFO_MIME_TYPE))->file($path) ?: 'application/octet-stream';
$inline = empty($_GET['download']) && in_array($mime, ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'], true);
header('Content-Type: ' . $mime);
header('Content-Length: ' . filesize($path));
header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . '; filename="' . preg_replace('/[^A-Za-z0-9._-]/', '_', $file) . '"');
readfile($path);
