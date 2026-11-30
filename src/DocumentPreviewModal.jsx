import React, { useState } from 'react';
import {
  X,
  Download,
  Printer,
  CheckCircle2,
  FileText,
  ShieldCheck,
  User,
  Calendar,
  BookOpen,
  Award,
  ExternalLink,
} from 'lucide-react';

export default function DocumentPreviewModal({ doc, onClose, onDownload }) {
  const [viewMode, setViewMode] = useState('visual'); // 'visual' | 'file'

  if (!doc) return null;

  const type = doc.type || (doc.title?.toLowerCase().includes('ktm') ? 'ktm' : doc.title?.toLowerCase().includes('jadwal') ? 'jadwal' : doc.title?.toLowerCase().includes('komitmen') ? 'komitmen' : 'general');
  const student = doc.student || {
    name: doc.studentName || 'Raka Pratama Putra',
    nim: doc.nim || '2211500142',
    email: doc.email || '2211500142@student.budiluhur.ac.id',
    phone: doc.phone || '081288994411',
    dosenPa: doc.dosenPa || 'Dr. Ir. Hendra Wijaya, M.Kom.',
    prodi: 'Teknik Informatika (S1)',
  };

  const handlePrint = () => {
    window.print();
  };

  const isRealFile = Boolean(doc.fileUrl && (doc.fileUrl.startsWith('./uploads/') || doc.fileUrl.startsWith('./api/file.php')));
  const isImage = isRealFile && /\.(jpg|jpeg|png|webp)/i.test(doc.fileUrl);
  const isPdf = isRealFile && /\.pdf/i.test(doc.fileUrl);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-doc-preview" onClick={(e) => e.stopPropagation()}>
        {/* Header Modal */}
        <div className="doc-modal-header">
          <div className="doc-modal-title-box">
            <span className="doc-modal-badge">{type.toUpperCase()}</span>
            <div>
              <h3>{doc.title}</h3>
              <p className="doc-modal-sub">{doc.fileName} · {doc.meta || 'Dokumen Resmi Terverifikasi'}</p>
            </div>
          </div>
          <div className="doc-modal-controls">
            {isRealFile && (
              <div className="view-mode-toggle">
                <button
                  type="button"
                  className={`toggle-chip ${viewMode === 'visual' ? 'active' : ''}`}
                  onClick={() => setViewMode('visual')}
                >
                  Format Resmi
                </button>
                <button
                  type="button"
                  className={`toggle-chip ${viewMode === 'file' ? 'active' : ''}`}
                  onClick={() => setViewMode('file')}
                >
                  Berkas Fisik Asli
                </button>
              </div>
            )}
            <button type="button" className="modal-close" onClick={onClose} title="Tutup">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="doc-modal-body">
          {viewMode === 'file' && isRealFile ? (
            <div className="real-file-frame">
              {isImage ? (
                <img src={doc.fileUrl} alt={doc.title} className="uploaded-file-img" />
              ) : isPdf ? (
                <iframe src={doc.fileUrl} title={doc.title} className="uploaded-file-iframe" />
              ) : (
                <div className="unsupported-preview">
                  <FileText size={48} className="text-blue" />
                  <p>Berkas ini berformat biner ({doc.fileName}).</p>
                  <a href={doc.fileUrl} download={doc.fileName} className="button button-primary btn-sm">
                    <Download size={14} /> Unduh Berkas Sekarang
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="visual-paper-wrap">
              {type === 'ktm' && (
                <div className="ktm-card-visual">
                  <div className="ktm-header">
                    <div className="ktm-brand">
                      <div className="ktm-logo-circle">
                        <Award size={22} color="#ffffff" />
                      </div>
                      <div>
                        <strong>UNIVERSITAS BUDI LUHUR</strong>
                        <span>FAKULTAS TEKNOLOGI INFORMASI</span>
                      </div>
                    </div>
                    <span className="ktm-card-pill">KTM DIGITAL</span>
                  </div>

                  <div className="ktm-body">
                    <div className="ktm-photo-box">
                      <div className="ktm-photo-inner">
                        <User size={54} color="#0f3460" />
                      </div>
                      <span className="ktm-verified-tag">
                        <CheckCircle2 size={12} /> AKTIF
                      </span>
                    </div>

                    <div className="ktm-details">
                      <div className="ktm-field">
                        <label>NAMA MAHASISWA</label>
                        <strong>{student.name}</strong>
                      </div>
                      <div className="ktm-row-grid">
                        <div className="ktm-field">
                          <label>NIM</label>
                          <span className="ktm-val-mono">{student.nim}</span>
                        </div>
                        <div className="ktm-field">
                          <label>PROGRAM STUDI</label>
                          <span>{student.prodi || 'Teknik Informatika (S1)'}</span>
                        </div>
                      </div>
                      <div className="ktm-row-grid">
                        <div className="ktm-field">
                          <label>DOSEN PEMBIMBING AKADEMIK</label>
                          <span>{student.dosenPa || 'Dosen Pembimbing Akademik'}</span>
                        </div>
                        <div className="ktm-field">
                          <label>BERLAKU HINGGA</label>
                          <span>Semester Genap 2026/2027</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="ktm-footer">
                    <div className="ktm-barcode-box">
                      <div className="barcode-bars" />
                      <span>*{student.nim}*</span>
                    </div>
                    <div className="ktm-stamp">
                      <span>TERVALIDASI SIAKAD UBL</span>
                      <small>Sistem Informasi Akademik Resmi</small>
                    </div>
                  </div>
                </div>
              )}

              {type === 'jadwal' && (
                <div className="official-document-paper">
                  <div className="official-letterhead">
                    <div className="official-logo-box">
                      <BookOpen size={30} color="#0f3460" />
                    </div>
                    <div>
                      <h4>UNIVERSITAS BUDI LUHUR</h4>
                      <p>BIRO ADMINISTRASI AKADEMIK & KEMAHASISWAAN (BAAK)</p>
                      <small>Jl. Ciledug Raya, Petukangan Utara, Pesanggrahan, Jakarta Selatan 12260</small>
                    </div>
                  </div>
                  <div className="letterhead-divider" />

                  <div className="doc-paper-header">
                    <h3>KARTU RENCANA STUDI & JADWAL KULIAH MAHASISWA</h3>
                    <p>Tahun Akademik 2026/2027 — Semester Ganjil</p>
                  </div>

                  <div className="student-meta-table">
                    <div>
                      <span>NIM:</span> <strong>{student.nim}</strong>
                    </div>
                    <div>
                      <span>Nama Mahasiswa:</span> <strong>{student.name}</strong>
                    </div>
                    <div>
                      <span>Program Studi:</span> <strong>{student.prodi || 'Teknik Informatika (S1)'}</strong>
                    </div>
                    <div>
                      <span>Dosen Pembimbing PA:</span> <strong>{student.dosenPa || 'Dosen PA'}</strong>
                    </div>
                  </div>

                  <table className="schedule-table">
                    <thead>
                      <tr>
                        <th>No</th>
                        <th>Kode MK</th>
                        <th>Mata Kuliah</th>
                        <th>SKS</th>
                        <th>Kelas</th>
                        <th>Hari & Jam</th>
                        <th>Ruang</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>1</td>
                        <td>TI-301</td>
                        <td>Cross-Cultural English & Public Speaking</td>
                        <td>3</td>
                        <td>AA</td>
                        <td>Senin, 08:00 - 10:30</td>
                        <td>Lab Bahasa 2</td>
                      </tr>
                      <tr>
                        <td>2</td>
                        <td>TI-305</td>
                        <td>Intercultural Collaboration Project</td>
                        <td>3</td>
                        <td>AB</td>
                        <td>Rabu, 10:30 - 13:00</td>
                        <td>Lab Komputer 4</td>
                      </tr>
                      <tr>
                        <td>3</td>
                        <td>TI-312</td>
                        <td>Global Youth Leadership & Ethics</td>
                        <td>2</td>
                        <td>BA</td>
                        <td>Kamis, 13:30 - 15:10</td>
                        <td>R. 402 Gedung Teater</td>
                      </tr>
                      <tr>
                        <td>4</td>
                        <td>TI-402</td>
                        <td>International Communication Seminar</td>
                        <td>3</td>
                        <td>AA</td>
                        <td>Jumat, 09:00 - 11:30</td>
                        <td>R. Konferensi Internasional</td>
                      </tr>
                      <tr className="schedule-ocep-highlight">
                        <td>★</td>
                        <td>OCEP-01</td>
                        <td>One Classroom, Bigger World (UBL × Japan)</td>
                        <td>2</td>
                        <td>Int. Exch.</td>
                        <td>Sabtu, 09:00 - 11:00</td>
                        <td>Virtual Live Zoom / Global</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan="3"><strong>Total Beban SKS Semester Ini:</strong></td>
                        <td colSpan="4"><strong>13 SKS (Bebas Bentrok dengan Program OCEP)</strong></td>
                      </tr>
                    </tfoot>
                  </table>

                  <div className="doc-signatures">
                    <div className="sig-block">
                      <p>Disetujui Dosen PA,</p>
                      <div className="sig-space" />
                      <strong>{student.dosenPa || 'Dosen PA'}</strong>
                      <span>NIP. 198204122005011002</span>
                    </div>
                    <div className="sig-block">
                      <p>Jakarta, Oktober 2026</p>
                      <p>Mahasiswa Bersangkutan,</p>
                      <div className="sig-space" />
                      <strong>{student.name}</strong>
                      <span>NIM. {student.nim}</span>
                    </div>
                  </div>
                </div>
              )}

              {type === 'komitmen' && (
                <div className="official-document-paper">
                  <div className="official-letterhead">
                    <div className="official-logo-box">
                      <ShieldCheck size={30} color="#c0392b" />
                    </div>
                    <div>
                      <h4>PANITIA ONE CLASSROOM, BIGGER WORLD (OCEP)</h4>
                      <p>UNIVERSITAS BUDI LUHUR × JAPAN YOUTH EXCHANGE PROGRAM</p>
                      <small>Sekretariat OCEP: Gedung Rektorat Lt. 2, Jl. Ciledug Raya, Jakarta Selatan</small>
                    </div>
                  </div>
                  <div className="letterhead-divider red-divider" />

                  <div className="doc-paper-header">
                    <h3>SURAT PERNYATAAN KOMITMEN PESERTA</h3>
                    <p>Nomor: SPK/OCEP-UBL/{student.nim.slice(-4)}/2026</p>
                  </div>

                  <p className="paper-body-lead">Yang bertanda tangan di bawah ini:</p>
                  <table className="paper-identity-table">
                    <tbody>
                      <tr>
                        <td style={{ width: 170 }}>Nama Lengkap</td>
                        <td>: <strong>{student.name}</strong></td>
                      </tr>
                      <tr>
                        <td>Nomor Induk Mahasiswa</td>
                        <td>: <strong>{student.nim}</strong></td>
                      </tr>
                      <tr>
                        <td>Email Kampus</td>
                        <td>: {student.email}</td>
                      </tr>
                      <tr>
                        <td>Nomor Telepon / WA</td>
                        <td>: {student.phone}</td>
                      </tr>
                      <tr>
                        <td>Dosen Pembimbing PA</td>
                        <td>: {student.dosenPa}</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="commitment-statement-paper">
                    <p>Dengan ini menyatakan dengan sesungguhnya dan penuh kesadaran bahwa:</p>
                    <ol>
                      <li>
                        <strong>{doc.content || 'Saya berkomitmen mengikuti seluruh rangkaian kegiatan pertukaran budaya dan bahasa Inggris OCEP 2026 hingga selesai dengan penuh tanggung jawab.'}</strong>
                      </li>
                      <li>
                        Bersedia hadir tepat waktu pada setiap sesi Live Zoom pertemuan bersama mentor dan rekan mahasiswa dari Jepang.
                      </li>
                      <li>
                        Berpartisipasi aktif dalam kegiatan <em>Small Group Discussion</em> serta menjaga etika, tata tertib, dan nama baik Universitas Budi Luhur.
                      </li>
                      <li>
                        Sanggup menuntaskan seluruh tugas kelompok dan evaluasi akhir demi pemenuhan syarat penerbitan <strong>e-Sertifikat Resmi OCEP</strong>.
                      </li>
                    </ol>
                    <p className="paper-body-closing">
                      Demikian surat pernyataan komitmen ini saya buat dengan sebenarnya tanpa paksaan dari pihak mana pun untuk digunakan sebagaimana mestinya.
                    </p>
                  </div>

                  <div className="doc-signatures">
                    <div className="sig-block">
                      <p>Mengetahui,</p>
                      <p>Koordinator Program OCEP UBL</p>
                      <div className="official-stamp-box">
                        <span className="stamp-circle">TERVERIFIKASI PANITIA OCEP 2026</span>
                      </div>
                      <strong>Dr. Ratna Dewi, M.Hum.</strong>
                      <span>Koordinator Kerjasama Internasional</span>
                    </div>

                    <div className="sig-block">
                      <p>Jakarta, Oktober 2026</p>
                      <p>Mahasiswa Pembuat Pernyataan,</p>
                      <div className="materai-box">
                        <span className="materai-tag">METERAI ELEKTRONIK</span>
                        <small>TELAH TERVERIFIKASI</small>
                      </div>
                      <strong>{student.name}</strong>
                      <span>NIM. {student.nim}</span>
                    </div>
                  </div>
                </div>
              )}

              {(type === 'materi' || type === 'template' || type === 'general') && (
                <div className="official-document-paper">
                  <div className="official-letterhead">
                    <div className="official-logo-box">
                      <BookOpen size={30} color="#0f3460" />
                    </div>
                    <div>
                      <h4>MODUL RESMI PEMBELAJARAN OCEP 2026</h4>
                      <p>Cross-Cultural Communication & English Speaking Exchange</p>
                      <small>Universitas Budi Luhur × Japan Partner Universities</small>
                    </div>
                  </div>
                  <div className="letterhead-divider" />

                  <div className="doc-paper-header">
                    <h3>{doc.title}</h3>
                    <p>{doc.meta}</p>
                  </div>

                  <div className="module-preview-card">
                    <h4>Ringkasan Modul & Pedoman Pembahasan:</h4>
                    <p className="module-desc-lead">
                      {doc.content || 'Materi panduan percakapan, topik diskusi kelompok, dan etika komunikasi antar-budaya.'}
                    </p>

                    <div className="module-topics-grid">
                      <div className="topic-item">
                        <strong>Topik 1: Ice Breaking & Introductions</strong>
                        <p>Tata krama memperkenalkan latar belakang budaya, minat, dan kehidupan perkuliahan di Jakarta & Tokyo.</p>
                      </div>
                      <div className="topic-item">
                        <strong>Topik 2: Interactive Breakout Practice</strong>
                        <p>Panduan percakapan terarah berpasangan untuk melatih kepercayaan diri berbicara bahasa Inggris santai namun sopan.</p>
                      </div>
                      <div className="topic-item">
                        <strong>Topik 3: Key Reflection & Feedback</strong>
                        <p>Catatan kosakata baru (*vocabulary builder*) dan evaluasi kecil bersama fasilitator kelas.</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="doc-modal-footer no-print">
          <div className="doc-footer-meta">
            <span className="status-indicator-dot" />
            <span>Dokumen Terautentikasi oleh Sistem SIAKAD OCEP</span>
          </div>

          <div className="doc-footer-buttons">
            <button
              type="button"
              className="button button-outline btn-sm"
              onClick={handlePrint}
            >
              <Printer size={15} /> Cetak / Simpan PDF
            </button>
            <button
              type="button"
              className="button button-primary btn-sm"
              onClick={() => onDownload(doc.fileName, doc.content, doc.fileUrl)}
            >
              <Download size={15} /> Unduh Berkas ({doc.fileName})
            </button>
            <button
              type="button"
              className="button button-outline btn-sm"
              onClick={onClose}
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

