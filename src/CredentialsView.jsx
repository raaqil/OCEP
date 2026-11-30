import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck,
  Printer,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getStudentCertificateNumber, getStudentRegNumber } from './portalData';

function drawRegistrationCardPNG(student, classNameStr, groupNameStr, viewerRole = 'mahasiswa') {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 780;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 1200, 780);

  const grad = ctx.createLinearGradient(0, 0, 1200, 130);
  grad.addColorStop(0, '#0f3868');
  grad.addColorStop(1, '#15569d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 135);

  ctx.fillStyle = '#e91637';
  ctx.fillRect(0, 135, 1200, 6);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "DM Sans", sans-serif';
  ctx.fillText('KARTU BUKTI PENDAFTARAN PESERTA OCEP', 48, 62);
  ctx.font = '500 16px "DM Sans", sans-serif';
  ctx.fillStyle = '#dbeafe';
  ctx.fillText('One Classroom, Bigger World · Universitas Budi Luhur × Japan Exchange', 48, 96);

  const regNo = getStudentRegNumber(student);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(830, 32, 322, 72);
  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 12px "DM Sans", sans-serif';
  ctx.fillText('NOMOR REGISTRASI RESMI', 848, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "DM Sans", sans-serif';
  ctx.fillText(regNo, 848, 86);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px "DM Sans", sans-serif';
  ctx.fillText('Biodata Akademik Mahasiswa', 48, 195);

  const fields = [
    ['Nama Lengkap', student.name || '-'],
    ['NIM', student.nim || '-'],
    ['Email Kampus', student.email || '-'],
    ['No. Telepon / WA', student.phone || '-'],
    ['Dosen Penasihat Akademik', student.dosenPa || '-'],
    ['Tanggal Pendaftaran', student.registeredAt || '2026-10-30'],
    ['Kelas Penempatan', classNameStr || 'Menunggu Pembagian Kelas'],
    ['Kelompok Diskusi', groupNameStr || 'Menunggu Pembagian Kelompok'],
  ];

  fields.forEach(([label, val], idx) => {
    const y = 240 + idx * 54;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(48, y - 26, 680, 42);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 14px "DM Sans", sans-serif';
    ctx.fillText(label, 64, y);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15px "DM Sans", sans-serif';
    ctx.fillText(String(val).slice(0, 46), 310, y);
  });

  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(770, 175, 382, 490);
  ctx.fillRect(770, 175, 382, 490);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px "DM Sans", sans-serif';
  ctx.fillText('Status Administrasi Pendaftaran', 798, 218);

  const statuses =
    viewerRole === 'mahasiswa'
      ? [
          ['Status Pengajuan Formulir', (student.statusPengajuan || 'diajukan').toUpperCase()],
          ['Verifikasi Berkas Admin', student.verificationStatus || 'Menunggu Verifikasi'],
        ]
      : [
          ['Verifikasi Berkas Admin', student.verificationStatus || 'Menunggu Verifikasi'],
          ['Status Seleksi Kaprodi', student.selectionStatus || 'Menunggu'],
          ['Status Kelulusan Akhir', student.completionStatus || 'Aktif'],
        ];

  statuses.forEach(([lbl, st], i) => {
    const y = 262 + i * 66;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(798, y - 24, 326, 50);
    ctx.strokeStyle = '#e2e8f0';
    ctx.strokeRect(798, y - 24, 326, 50);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 12px "DM Sans", sans-serif';
    ctx.fillText(lbl, 814, y - 4);
    ctx.fillStyle = st === 'Lolos' || st === 'Terverifikasi' || st === 'Lulus' || st === 'DIAJUKAN' ? '#15803d' : '#15569d';
    ctx.font = 'bold 15px "DM Sans", sans-serif';
    ctx.fillText(st, 814, y + 16);
  });

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px "DM Sans", sans-serif';
  ctx.fillText('Kelengkapan Dokumen:', 798, 480);

  const docs = [
    `✓ KTM: ${student.documents?.ktm?.name || 'Terunggah'}`,
    `✓ Jadwal: ${student.documents?.jadwal?.name || 'Terunggah'}`,
    `✓ Komitmen: ${student.documents?.komitmen?.name || 'Terunggah'}`,
  ];
  docs.forEach((d, idx) => {
    ctx.fillStyle = '#334155';
    ctx.font = '500 13px "DM Sans", sans-serif';
    ctx.fillText(d.slice(0, 42), 798, 512 + idx * 28);
  });

  ctx.fillStyle = '#15803d';
  ctx.font = 'bold 13px "DM Sans", sans-serif';
  ctx.fillText('TERDAFTAR DI SISTEM PORTAL SIAKAD OCEP', 798, 630);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 12px "DM Sans", sans-serif';
  ctx.fillText(`Dicetak: ${new Date().toLocaleDateString('id-ID')}`, 798, 650);

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 715, 1200, 65);
  ctx.fillStyle = '#475569';
  ctx.font = '500 13px "DM Sans", sans-serif';
  ctx.fillText(
    'Dokumen ini adalah bukti pendaftaran sah Program Pertukaran Budaya & Bahasa Inggris OCEP Universitas Budi Luhur.',
    48,
    752,
  );

  const link = document.createElement('a');
  link.download = `Bukti_Pendaftaran_OCEP_${student.nim}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function drawCertificatePNG(student, classNameStr) {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1120;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fffdf9';
  ctx.fillRect(0, 0, 1600, 1120);

  ctx.strokeStyle = '#0f3868';
  ctx.lineWidth = 18;
  ctx.strokeRect(36, 36, 1528, 1048);

  ctx.strokeStyle = '#e91637';
  ctx.lineWidth = 3;
  ctx.strokeRect(62, 62, 1476, 996);

  ctx.fillStyle = '#0f3868';
  ctx.fillRect(62, 62, 70, 12);
  ctx.fillRect(62, 62, 12, 70);
  ctx.fillRect(1468, 62, 70, 12);
  ctx.fillRect(1526, 62, 12, 70);
  ctx.fillRect(62, 1046, 70, 12);
  ctx.fillRect(62, 988, 12, 70);
  ctx.fillRect(1468, 1046, 70, 12);
  ctx.fillRect(1526, 988, 12, 70);

  ctx.textAlign = 'center';

  ctx.fillStyle = '#15569d';
  ctx.font = 'bold 20px "DM Sans", sans-serif';
  ctx.fillText('UNIVERSITAS BUDI LUHUR (INDONESIA)  ×  JAPAN YOUTH EXCHANGE', 800, 155);

  ctx.fillStyle = '#e91637';
  ctx.font = 'bold 16px "DM Sans", sans-serif';
  ctx.fillText('ONE CLASSROOM, BIGGER WORLD (OCEP)', 800, 190);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('CERTIFICATE OF COMPLETION', 800, 285);

  const certNo = getStudentCertificateNumber(student);
  ctx.fillStyle = '#64748b';
  ctx.font = '600 17px "DM Sans", sans-serif';
  ctx.fillText(`Certificate No: ${certNo}`, 800, 330);

  ctx.fillStyle = '#475569';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('This certificate is proudly presented to:', 800, 405);

  ctx.fillStyle = '#0f3868';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(student.name, 800, 485);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(420, 510);
  ctx.lineTo(1180, 510);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 20px "DM Sans", sans-serif';
  ctx.fillText(`Student ID (NIM): ${student.nim}`, 800, 550);

  ctx.fillStyle = '#334155';
  ctx.font = '400 22px "DM Sans", sans-serif';
  ctx.fillText(
    'for successfully completing the Bilateral English Conversation & Cross-Cultural Exchange Program',
    800,
    620,
  );
  ctx.fillText(
    `in "${classNameStr || 'Batch 1 - Speaking & Cultural Exchange Class'}" with active participation and commitment.`,
    800,
    656,
  );

  ctx.beginPath();
  ctx.arc(800, 820, 68, 0, Math.PI * 2);
  ctx.fillStyle = '#fff1f2';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#e91637';
  ctx.stroke();

  ctx.fillStyle = '#e91637';
  ctx.font = 'bold 15px "DM Sans", sans-serif';
  ctx.fillText('OCEP OFFICIAL', 800, 812);
  ctx.font = 'bold 18px "DM Sans", sans-serif';
  ctx.fillText('VERIFIED', 800, 836);

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(230, 860);
  ctx.lineTo(570, 860);
  ctx.stroke();

  ctx.fillStyle = '#15569d';
  ctx.font = 'italic bold 26px Georgia, serif';
  ctx.fillText('Ratna Dewi', 400, 835);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 19px "DM Sans", sans-serif';
  ctx.fillText('Dr. Ratna Dewi, M.Hum.', 400, 895);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 15px "DM Sans", sans-serif';
  ctx.fillText('Koordinator Program OCEP', 400, 922);

  ctx.beginPath();
  ctx.moveTo(1030, 860);
  ctx.lineTo(1370, 860);
  ctx.stroke();

  ctx.fillStyle = '#15569d';
  ctx.font = 'italic bold 26px Georgia, serif';
  ctx.fillText('Arief Wibowo', 1200, 835);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 19px "DM Sans", sans-serif';
  ctx.fillText('Dr. Arief Wibowo, M.Kom.', 1200, 895);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 15px "DM Sans", sans-serif';
  ctx.fillText('Ketua Program Studi (Kaprodi)', 1200, 922);

  const compLabel = (student.completionStatus || 'Aktif').toUpperCase();
  ctx.fillStyle = '#64748b';
  ctx.font = '500 15px "DM Sans", sans-serif';
  ctx.fillText(
    `Jakarta, Indonesia · Status Akademik: ${compLabel} · Validasi SIAKAD OCEP`,
    800,
    995,
  );

  const link = document.createElement('a');
  link.download = `e-Sertifikat_OCEP_${student.nim}_${student.name.replace(/\s+/g, '_')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export default function CredentialsView({
  student,
  classes,
  groups,
  attendance = [],
  viewerRole = 'mahasiswa',
  onNotify,
}) {
  const [subView, setSubView] = useState('bukti');
  const [previewSimulated, setPreviewSimulated] = useState(false);

  if (!student) return null;

  const isMahasiswaViewer = viewerRole === 'mahasiswa';
  const regNumber = getStudentRegNumber(student);
  const certNumber = getStudentCertificateNumber(student);
  const assignedClass = classes.find((c) => c.id === student.classId);
  const assignedGroup = groups.find((g) => g.id === student.groupId);

  const studentAttendance = isMahasiswaViewer
    ? []
    : attendance.filter(
        (a) => (a.studentId === student.id || a.nim === student.nim) && a.status === 'Hadir',
      );
  const isGraduated = !isMahasiswaViewer && (student.completionStatus === 'Lulus' || student.statusKelulusan === 'lulus');
  const canViewCert = !isMahasiswaViewer && (isGraduated || previewSimulated);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="credentials-wrapper">
      <div className="credentials-switcher no-print">
        <div className="cred-tabs">
          <button
            type="button"
            className={`cred-tab-btn ${subView === 'bukti' ? 'active' : ''}`}
            onClick={() => setSubView('bukti')}
          >
            <FileCheck size={16} />
            <span>Kartu Bukti Pendaftaran</span>
          </button>
          {!isMahasiswaViewer && (
            <button
              type="button"
              className={`cred-tab-btn ${subView === 'sertifikat' ? 'active' : ''}`}
              onClick={() => setSubView('sertifikat')}
            >
              <Award size={16} />
              <span>e-Sertifikat Kelulusan</span>
              {isGraduated && <span className="cert-ready-dot">Lulus</span>}
            </button>
          )}
        </div>

        {subView === 'bukti' || isMahasiswaViewer ? (
          <div className="cred-action-btns">
            <button
              type="button"
              className="button button-outline btn-sm"
              onClick={handlePrint}
            >
              <Printer size={14} /> Cetak / Simpan PDF
            </button>
            <button
              type="button"
              className="button button-primary btn-sm"
              onClick={() => {
                drawRegistrationCardPNG(student, assignedClass?.name, assignedGroup?.name, viewerRole);
                onNotify?.('Kartu Bukti Pendaftaran (.PNG) berhasil diunduh!');
              }}
            >
              <Download size={14} /> Unduh Kartu Bukti (.PNG)
            </button>
          </div>
        ) : (
          canViewCert && (
            <div className="cred-action-btns">
              <button
                type="button"
                className="button button-outline btn-sm"
                onClick={handlePrint}
              >
                <Printer size={14} /> Cetak Sertifikat (PDF)
              </button>
              <button
                type="button"
                className="button button-primary btn-sm"
                onClick={() => {
                  drawCertificatePNG(student, assignedClass?.name);
                  onNotify?.('e-Sertifikat Kelulusan (.PNG) berhasil diunduh!');
                }}
              >
                <Download size={14} /> Unduh e-Sertifikat (.PNG)
              </button>
            </div>
          )
        )}
      </div>

      {(subView === 'bukti' || isMahasiswaViewer) && (
        <div className="reg-proof-sheet printable-area">
          <div className="reg-proof-header">
            <div className="reg-proof-brand">
              <img src="./assets/budi_luhur.png" alt="Logo UBL" width="52" height="52" />
              <div>
                <span className="reg-proof-kicker">BUKTI PENDAFTARAN RESMI PESERTA</span>
                <h3>ONE CLASSROOM, BIGGER WORLD (OCEP)</h3>
                <p>Universitas Budi Luhur, Indonesia × Japan Youth Exchange Program</p>
              </div>
            </div>
            <div className="reg-number-badge">
              <small>NOMOR REGISTRASI</small>
              <strong>{regNumber}</strong>
              <span>Terdaftar: {student.registeredAt || '2026-10-30'}</span>
            </div>
          </div>

          <div className="reg-proof-body">
            <div className="reg-biodata-col">
              <h4>I. Data Akademik Pendaftar</h4>
              <div className="reg-kv-table">
                <div className="reg-kv-row">
                  <span>Nama Lengkap Mahasiswa</span>
                  <strong>{student.name}</strong>
                </div>
                <div className="reg-kv-row">
                  <span>Nomor Induk Mahasiswa (NIM)</span>
                  <strong>{student.nim}</strong>
                </div>
                <div className="reg-kv-row">
                  <span>Email Kampus Resmi</span>
                  <strong>{student.email}</strong>
                </div>
                <div className="reg-kv-row">
                  <span>No. Telepon / WhatsApp</span>
                  <strong>{student.phone}</strong>
                </div>
                <div className="reg-kv-row">
                  <span>Dosen Penasihat Akademik (PA)</span>
                  <strong>{student.dosenPa}</strong>
                </div>
                <div className="reg-kv-row">
                  <span>Kelas Penempatan OCEP</span>
                  <strong>{assignedClass?.name || 'Menunggu Pembagian Kelas'}</strong>
                </div>
                <div className="reg-kv-row">
                  <span>Kelompok Diskusi (Breakout)</span>
                  <strong>{assignedGroup?.name || 'Menunggu Pembagian Kelompok'}</strong>
                </div>
              </div>

              <h4 style={{ marginTop: 22 }}>II. Status Berkas Persyaratan</h4>
              <div className="reg-docs-checklist">
                <div className="reg-doc-pill">
                  <CheckCircle2 size={16} className="text-green" />
                  <div>
                    <strong>Kartu Tanda Mahasiswa (KTM)</strong>
                    <small>{student.documents?.ktm?.name || 'Terunggah'}</small>
                  </div>
                </div>
                <div className="reg-doc-pill">
                  <CheckCircle2 size={16} className="text-green" />
                  <div>
                    <strong>Jadwal Kuliah Semester Berjalan</strong>
                    <small>{student.documents?.jadwal?.name || 'Terunggah'}</small>
                  </div>
                </div>
                <div className="reg-doc-pill">
                  <CheckCircle2 size={16} className="text-green" />
                  <div>
                    <strong>Surat Keterangan Komitmen</strong>
                    <small>{student.documents?.komitmen?.name || 'Terunggah'}</small>
                  </div>
                </div>
              </div>
            </div>

            <div className="reg-validation-col">
              <div className="reg-status-summary-box">
                <h4>Status Administrasi Pendaftaran</h4>
                <div className="reg-stage-item">
                  <span>1. Status Pengajuan Formulir</span>
                  <strong className={student.statusPengajuan === 'draft' ? 'text-amber' : 'text-green'}>
                    {(student.statusPengajuan || 'diajukan').toUpperCase()}
                  </strong>
                </div>
                <div className="reg-stage-item">
                  <span>2. Verifikasi Berkas (Koordinator)</span>
                  <strong
                    className={
                      student.verificationStatus === 'Terverifikasi'
                        ? 'text-green'
                        : student.verificationStatus === 'Ditolak'
                          ? 'text-red'
                          : 'text-amber'
                    }
                  >
                    {student.verificationStatus}
                  </strong>
                </div>
                {student.catatanVerifAdmin && (
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 6 }}>
                    <em>Catatan Verifikator: {student.catatanVerifAdmin}</em>
                  </div>
                )}

                {!isMahasiswaViewer && (
                  <>
                    <div className="reg-stage-item" style={{ marginTop: 8 }}>
                      <span>3. Seleksi Akademik (Kaprodi)</span>
                      <strong
                        className={
                          student.selectionStatus === 'Lolos'
                            ? 'text-green'
                            : student.selectionStatus === 'Tidak Lolos'
                              ? 'text-red'
                              : 'text-amber'
                        }
                      >
                        {student.selectionStatus || 'Menunggu'}
                      </strong>
                    </div>
                    <div className="reg-stage-item">
                      <span>4. Status Kelulusan Akhir</span>
                      <strong className={isGraduated ? 'text-green' : 'text-blue'}>
                        {student.completionStatus || 'Aktif'}
                      </strong>
                    </div>
                  </>
                )}
              </div>

              <div className="reg-qr-box">
                <QrCode size={68} strokeWidth={1.5} className="text-blue" />
                <div>
                  <strong>Validasi Digital SIAKAD</strong>
                  <small>ID: {regNumber}</small>
                  <span className="verified-stamp">
                    <ShieldCheck size={13} /> Bukti Sah Terverifikasi Sistem
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="reg-proof-footer">
            <p>
              Simpan kartu bukti pendaftaran ini sebagai tanda kepesertaan resmi dalam program OCEP Universitas Budi
              Luhur.
            </p>
            <span>Dicetak melalui Portal SIAKAD OCEP · {new Date().toLocaleDateString('id-ID')}</span>
          </div>
        </div>
      )}

      {!isMahasiswaViewer && subView === 'sertifikat' && (
        <div>
          {!isGraduated && (
            <div className="cert-progress-banner no-print">
              <div className="cert-progress-info">
                <Clock size={22} className="text-amber" />
                <div>
                  <strong>
                    Status Kelulusan Peserta Saat Ini: &ldquo;{student.completionStatus || 'Aktif'}&rdquo;
                  </strong>
                  <p>
                    e-Sertifikat resmi diterbitkan setelah Koordinator menetapkan status akhir kelulusan menjadi{' '}
                    <strong>Lulus</strong> setelah periode berakhir. (Rekap kehadiran tercatat: {studentAttendance.length}{' '}
                    sesi hadir).
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="button button-outline btn-sm"
                onClick={() => setPreviewSimulated(!previewSimulated)}
              >
                <Eye size={14} />{' '}
                {previewSimulated ? 'Sembunyikan Simulasi Sertifikat' : 'Lihat Pratinjau Desain e-Sertifikat'}
              </button>
            </div>
          )}

          {canViewCert && (
            <div className="ecertificate-frame printable-area">
              <div className="ecertificate-inner">
                {!isGraduated && (
                  <div className="cert-watermark-draft no-print">PRATINJAU SIMULASI BELUM LULUS</div>
                )}

                <div className="ecert-top-row">
                  <div className="ecert-inst">
                    <img src="./assets/budi_luhur.png" alt="Logo Universitas Budi Luhur" width="54" height="54" />
                    <div>
                      <strong>UNIVERSITAS BUDI LUHUR</strong>
                      <span>JAKARTA, INDONESIA</span>
                    </div>
                  </div>
                  <div className="ecert-program-badge">
                    <span>INDONESIA × JAPAN BILATERAL PROGRAM</span>
                    <strong>ONE CLASSROOM, BIGGER WORLD</strong>
                  </div>
                  <div className="ecert-jp">
                    <strong>日本の交流パートナー</strong>
                    <span>JAPAN EXCHANGE COMMUNITY</span>
                  </div>
                </div>

                <div className="ecert-main-body">
                  <p className="ecert-doc-type">CERTIFICATE OF COMPLETION</p>
                  <p className="ecert-number">Certificate No: {certNumber}</p>

                  <p className="ecert-presented">This certificate is proudly presented to</p>
                  <h2 className="ecert-student-name">{student.name}</h2>
                  <p className="ecert-student-nim">Student ID (NIM): {student.nim}</p>

                  <p className="ecert-citation">
                    for successfully completing the{' '}
                    <strong>One Classroom, Bigger World (OCEP)</strong> Collaborative English Conversation &
                    Cross-Cultural Exchange Program in{' '}
                    <strong>{assignedClass?.name || 'Batch 1 - Speaking & Cultural Exchange'}</strong>, demonstrating
                    active international communication, cultural appreciation, and global friendship between Indonesia
                    and Japan.
                  </p>
                </div>

                <div className="ecert-bottom-row">
                  <div className="ecert-sig-block">
                    <span className="ecert-sig-script">Ratna Dewi</span>
                    <div className="ecert-sig-line" />
                    <strong>Dr. Ratna Dewi, M.Hum.</strong>
                    <span>Koordinator Program OCEP</span>
                  </div>

                  <div className="ecert-seal">
                    <div className="ecert-seal-ring">
                      <Sparkles size={18} />
                      <strong>OCEP VERIFIED</strong>
                      <small>{(student.completionStatus || 'Aktif').toUpperCase()}</small>
                    </div>
                  </div>

                  <div className="ecert-sig-block">
                    <span className="ecert-sig-script">Arief Wibowo</span>
                    <div className="ecert-sig-line" />
                    <strong>Dr. Arief Wibowo, M.Kom.</strong>
                    <span>Ketua Program Studi (Kaprodi)</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
