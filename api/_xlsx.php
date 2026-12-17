<?php
/**
 * Native Office Open XML (.xlsx) Generator & Parser
 * Mendukung pembuatan & pembacaan file Excel (.xlsx) murni tanpa library eksternal.
 */

function xlsx_col_letter(int $colIndex): string
{
    $letter = '';
    while ($colIndex >= 0) {
        $letter = chr(($colIndex % 26) + 65) . $letter;
        $colIndex = intdiv($colIndex, 26) - 1;
    }
    return $letter;
}

function xlsx_xml_escape(string $val): string
{
    return htmlspecialchars($val, ENT_XML1 | ENT_QUOTES, 'UTF-8');
}

/**
 * Pure-PHP ZIP archive builder (digunakan untuk membungkus struktur XML .xlsx)
 * Bekerja dengan atau tanpa ekstensi php_zip.
 */
function build_zip_binary(array $files): string
{
    $localData = '';
    $centralDir = '';
    $offset = 0;
    $count = count($files);

    foreach ($files as $name => $content) {
        $name = str_replace('\\', '/', $name);
        $uncompressedSize = strlen($content);
        $crc = crc32($content);
        $compressed = gzdeflate($content, 6);
        $compressedSize = strlen($compressed);

        // Local file header
        $localHeader = pack(
            'VvvvvvVVVvv',
            0x04034b50,
            20,
            0,
            8,
            0,
            0,
            $crc,
            $compressedSize,
            $uncompressedSize,
            strlen($name),
            0
        ) . $name . $compressed;

        // Central directory file header
        $centralHeader = pack(
            'VvvvvvvVVVvvvvvVV',
            0x02014b50,
            20,
            20,
            0,
            8,
            0,
            0,
            $crc,
            $compressedSize,
            $uncompressedSize,
            strlen($name),
            0,
            0,
            0,
            0,
            32,
            $offset
        ) . $name;

        $localData .= $localHeader;
        $centralDir .= $centralHeader;
        $offset += strlen($localHeader);
    }

    $endOfCentralDir = pack(
        'VvvvvVVv',
        0x06054b50,
        0,
        0,
        $count,
        $count,
        strlen($centralDir),
        $offset,
        0
    );

    return $localData . $centralDir . $endOfCentralDir;
}

/**
 * Pure-PHP ZIP archive extractor (membaca file di dalam .xlsx)
 */
function extract_zip_entries(string $filePath): array
{
    if (class_exists('ZipArchive')) {
        $zip = new ZipArchive();
        if ($zip->open($filePath) === true) {
            $entries = [];
            $totalSize = 0;
            if ($zip->numFiles > 200) send_error('Arsip Excel memiliki terlalu banyak bagian.', 422);
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $stat = $zip->statIndex($i);
                $totalSize += (int) $stat['size'];
                if ($totalSize > 30 * 1024 * 1024) send_error('Isi arsip Excel melebihi batas 30 MB.', 422);
                $name = $zip->getNameIndex($i);
                $entries[$name] = $zip->getFromIndex($i);
            }
            $zip->close();
            return $entries;
        }
    }

    $raw = @file_get_contents($filePath);
    if ($raw === false) {
        return [];
    }

    $entries = [];
    $len = strlen($raw);
    $pos = 0;

    while ($pos + 30 <= $len) {
        $sig = unpack('V', substr($raw, $pos, 4))[1];
        if ($sig !== 0x04034b50) {
            break;
        }
        $head = unpack('vver/vflag/vmethod/vmtime/vmdate/Vcrc/Vcomp/Vuncomp/vnamelen/vextralen', substr($raw, $pos + 4, 26));
        $name = substr($raw, $pos + 30, $head['namelen']);
        $dataOffset = $pos + 30 + $head['namelen'] + $head['extralen'];
        $compData = substr($raw, $dataOffset, $head['comp']);

        if ($head['method'] === 0) {
            $entries[$name] = $compData;
        } elseif ($head['method'] === 8) {
            $inflated = @gzinflate($compData, 30 * 1024 * 1024);
            if ($inflated !== false) {
                $entries[$name] = $inflated;
            }
        }
        $pos = $dataOffset + $head['comp'];
    }

    return $entries;
}

/**
 * Menghasilkan biner file Excel (.xlsx) dari array 2D baris data
 */
function generate_xlsx_binary(array $rows, string $sheetTitle = 'Rekap Absensi OCEP'): string
{
    $sheetXmlRows = '';
    foreach ($rows as $rIdx => $row) {
        $rowNum = $rIdx + 1;
        $styleAttr = ($rowNum === 1) ? ' s="1"' : ' s="0"';
        $sheetXmlRows .= '<row r="' . $rowNum . '">';
        $cIdx = 0;
        foreach ($row as $cellVal) {
            $colRef = xlsx_col_letter($cIdx) . $rowNum;
            $strVal = xlsx_xml_escape((string) $cellVal);
            $sheetXmlRows .= '<c r="' . $colRef . '" t="inlineStr"' . $styleAttr . '><is><t xml:space="preserve">' . $strVal . '</t></is></c>';
            $cIdx++;
        }
        $sheetXmlRows .= '</row>';
    }

    $contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        . '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        . '<Default Extension="xml" ContentType="application/xml"/>'
        . '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        . '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        . '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
        . '</Types>';

    $rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        . '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        . '</Relationships>';

    $safeTitle = xlsx_xml_escape(substr($sheetTitle, 0, 31));
    $workbook = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        . '<sheets><sheet name="' . $safeTitle . '" sheetId="1" r:id="rId1"/></sheets>'
        . '</workbook>';

    $workbookRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        . '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
        . '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
        . '</Relationships>';

    $styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        . '<fonts count="2">'
        . '<font><sz val="11"/><name val="Calibri"/></font>'
        . '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'
        . '</fonts>'
        . '<fills count="3">'
        . '<fill><patternFill patternType="none"/></fill>'
        . '<fill><patternFill patternType="gray125"/></fill>'
        . '<fill><patternFill patternType="solid"><fgColor rgb="FF0F3868"/></patternFill></fill>'
        . '</fills>'
        . '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
        . '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        . '<cellXfs count="2">'
        . '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
        . '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
        . '</cellXfs>'
        . '</styleSheet>';

    $sheet1 = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        . '<cols>'
        . '<col min="1" max="1" width="16" customWidth="1"/>'
        . '<col min="2" max="2" width="28" customWidth="1"/>'
        . '<col min="3" max="4" width="32" customWidth="1"/>'
        . '<col min="5" max="6" width="16" customWidth="1"/>'
        . '<col min="7" max="7" width="16" customWidth="1"/>'
        . '<col min="8" max="8" width="36" customWidth="1"/>'
        . '</cols>'
        . '<sheetData>' . $sheetXmlRows . '</sheetData>'
        . '</worksheet>';

    return build_zip_binary([
        '[Content_Types].xml' => $contentTypes,
        '_rels/.rels' => $rels,
        'xl/workbook.xml' => $workbook,
        'xl/_rels/workbook.xml.rels' => $workbookRels,
        'xl/styles.xml' => $styles,
        'xl/worksheets/sheet1.xml' => $sheet1,
    ]);
}

/**
 * Mengonversi huruf kolom Excel (A, B, ..., AA) ke indeks 0-based
 */
function xlsx_col_to_index(string $cellRef): int
{
    if (!preg_match('/^([A-Z]+)/i', $cellRef, $m)) {
        return 0;
    }
    $letters = strtoupper($m[1]);
    $idx = 0;
    for ($i = 0; $i < strlen($letters); $i++) {
        $idx = $idx * 26 + (ord($letters[$i]) - 64);
    }
    return $idx - 1;
}

/**
 * Membaca dan mem-parsing file .xlsx menjadi array 2D baris data
 */
function parse_xlsx_file(string $filePath): array
{
    $entries = extract_zip_entries($filePath);
    if (empty($entries['xl/worksheets/sheet1.xml'])) {
        return [];
    }

    $sharedStrings = [];
    if (!empty($entries['xl/sharedStrings.xml'])) {
        $ssXml = @simplexml_load_string($entries['xl/sharedStrings.xml'], 'SimpleXMLElement', LIBXML_NONET);
        if ($ssXml !== false) {
            foreach ($ssXml->si as $si) {
                if (isset($si->t)) {
                    $sharedStrings[] = (string) $si->t;
                } elseif (isset($si->r)) {
                    $text = '';
                    foreach ($si->r as $run) {
                        $text .= (string) $run->t;
                    }
                    $sharedStrings[] = $text;
                } else {
                    $sharedStrings[] = '';
                }
            }
        }
    }

    $sheetXml = @simplexml_load_string($entries['xl/worksheets/sheet1.xml'], 'SimpleXMLElement', LIBXML_NONET);
    if ($sheetXml === false || !isset($sheetXml->sheetData)) {
        return [];
    }

    $rows = [];
    foreach ($sheetXml->sheetData->row as $rowNode) {
        $rowCells = [];
        $maxCol = -1;
        foreach ($rowNode->c as $c) {
            $ref = (string) $c['r'];
            $type = (string) $c['t'];
            $colIdx = $ref !== '' ? xlsx_col_to_index($ref) : ($maxCol + 1);
            if ($colIdx > 100 || count($rows) >= 5001) send_error('Dimensi Excel melebihi batas impor.', 422);
            $val = '';

            if ($type === 's') {
                $ssIdx = (int) $c->v;
                $val = $sharedStrings[$ssIdx] ?? '';
            } elseif ($type === 'inlineStr') {
                $val = isset($c->is->t) ? (string) $c->is->t : '';
            } else {
                $val = isset($c->v) ? (string) $c->v : '';
            }

            $rowCells[$colIdx] = trim($val);
            if ($colIdx > $maxCol) {
                $maxCol = $colIdx;
            }
        }

        if ($maxCol >= 0) {
            $normalizedRow = [];
            for ($i = 0; $i <= $maxCol; $i++) {
                $normalizedRow[] = $rowCells[$i] ?? '';
            }
            $rows[] = $normalizedRow;
        }
    }

    return $rows;
}
