<?php
require_once __DIR__ . '/_bootstrap.php';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') send_error('Metode HTTP tidak diizinkan.', 405);
$pdo = get_pdo();
$rows = $pdo->query("SELECT id_periode AS id,nama_periode AS name,tanggal_buka_pendaftaran AS openRegDate,tanggal_tutup_pendaftaran AS closeRegDate,tanggal_mulai AS startDate,tanggal_selesai AS endDate,status_periode AS status FROM periode_ocep WHERE status_periode IN ('pendaftaran','berjalan') ORDER BY tanggal_mulai DESC")->fetchAll();
send_json(['ok' => true, 'periods' => $rows]);
