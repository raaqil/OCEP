<?php
require_once __DIR__ . '/_bootstrap.php';
$pdo = get_pdo();
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') send_error('Endpoint tidak ditemukan.', 404);
$me = require_auth($pdo);
send_json(['ok' => true, 'authenticated' => true, 'user' => $me, 'data' => data_for_user($pdo, $me)]);
