<?php
if (PHP_SAPI !== 'cli') exit(1);
require __DIR__ . '/../api/_bootstrap.php';
$pdo = get_pdo();
$db = $pdo->query('SELECT DATABASE()')->fetchColumn();
$snapshot = ['database' => $db, 'version' => $pdo->query('SELECT VERSION()')->fetchColumn(), 'tables' => []];
foreach ($pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN) as $table) {
    $snapshot['tables'][$table] = [
        'count' => (int) $pdo->query("SELECT COUNT(*) FROM `$table`")->fetchColumn(),
        'create' => $pdo->query("SHOW CREATE TABLE `$table`")->fetch()["Create Table"],
        'columns' => $pdo->query("SHOW FULL COLUMNS FROM `$table`")->fetchAll(),
        'indexes' => $pdo->query("SHOW INDEX FROM `$table`")->fetchAll(),
    ];
}
$s = $pdo->prepare('SELECT * FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=?');
$s->execute([$db]);
$snapshot['foreignKeys'] = $s->fetchAll();
$checks = [
    'periodMismatch' => 'SELECT COUNT(*) FROM peserta_kelas pk JOIN pendaftaran_mhs pm ON pm.id_pendaftaran=pk.id_pendaftaran JOIN kelas k ON k.id_kelas=pk.id_kelas WHERE k.id_periode<>pm.id_periode',
    'groupClassMismatch' => 'SELECT COUNT(*) FROM peserta_kelas pk JOIN kelompok_diskusi g ON g.id_kelompok=pk.id_kelompok WHERE g.id_kelas<>pk.id_kelas',
    'attendanceClassMismatch' => 'SELECT COUNT(*) FROM absensi a JOIN peserta_kelas pk ON pk.id_peserta=a.id_peserta JOIN pertemuan p ON p.id_pertemuan=a.id_pertemuan WHERE pk.id_kelas<>p.id_kelas',
    'inconsistentNim' => 'SELECT COUNT(*) FROM (SELECT id_user FROM pendaftaran_mhs GROUP BY id_user HAVING COUNT(DISTINCT nim)>1) q',
    'nimSharedBetweenAccounts' => 'SELECT COUNT(*) FROM (SELECT nim FROM pendaftaran_mhs GROUP BY nim HAVING COUNT(DISTINCT id_user)>1) q',
    'duplicateRegistrations' => 'SELECT COUNT(*) FROM (SELECT id_user,id_periode FROM pendaftaran_mhs GROUP BY id_user,id_periode HAVING COUNT(*)>1) q',
    'overfullClasses' => 'SELECT COUNT(*) FROM (SELECT k.id_kelas FROM kelas k JOIN peserta_kelas pk ON pk.id_kelas=k.id_kelas GROUP BY k.id_kelas,k.kuota_maksimal HAVING COUNT(*)>k.kuota_maksimal) q',
    'overfullGroups' => 'SELECT COUNT(*) FROM (SELECT g.id_kelompok FROM kelompok_diskusi g JOIN peserta_kelas pk ON pk.id_kelompok=g.id_kelompok GROUP BY g.id_kelompok,g.kuota_kelompok HAVING COUNT(*)>g.kuota_kelompok) q',
    'prematureHistoricalCompletion' => "SELECT COUNT(*) FROM peserta_kelas pk JOIN kelas k ON k.id_kelas=pk.id_kelas JOIN periode_ocep p ON p.id_periode=k.id_periode WHERE pk.status_kelulusan='lulus' AND DATE(pk.disetujui_pada)<=p.tanggal_selesai",
    'submittedWithoutTimestamp' => "SELECT COUNT(*) FROM pendaftaran_mhs WHERE status_pengajuan='diajukan' AND tgl_pengajuan IS NULL",
];
foreach ($checks as $name => $sql) {
    try { $snapshot['integrity'][$name] = (int) $pdo->query($sql)->fetchColumn(); }
    catch (PDOException $e) { $snapshot['integrity'][$name] = 'column_not_present'; }
}
echo json_encode($snapshot, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
