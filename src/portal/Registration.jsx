import { useState } from 'react';
import { FileText, Upload, Send } from 'lucide-react';
import { upload } from '../portalData';
import { Field, Badge, Empty, ErrorState, RecordForm } from './ui';

export function Documents({ student, preview }) {
  return <div className="o-document-list">{['ktm', 'jadwal', 'komitmen'].map(type => {
    const doc = student?.documents?.[type];
    return <div key={type}><FileText size={19} /><div><strong>{{ ktm: 'Kartu Tanda Mahasiswa', jadwal: 'Jadwal kuliah', komitmen: 'Surat komitmen' }[type]}</strong><small>{doc?.name ? `${doc.name}${doc.available === false ? ' (berkas fisik belum tersedia)' : ''}` : 'Belum diunggah'}</small></div>{doc?.name && <button className="o-text-button" onClick={() => preview(doc)}>Lihat berkas</button>}</div>;
  })}</div>;
}

export default function Registration({ data, me, periodId, act, preview, run, documentsOnly = false }) {
  const reg = data.registrations.find(r => r.userId === me.id && r.periodId === periodId);
  const student = data.users.find(u => u.id === me.id) || me;
  const [nim, setNim] = useState(reg?.nim || (me.nim !== '-' ? me.nim : '') || '');
  const [pa, setPa] = useState(reg?.dosenPa || '');
  const [templateId, setTemplateId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const editable = !reg || ((reg.statusPengajuan === 'draft' || reg.statusVerifAdmin === 'revisi') && !reg.classId);
  const period = data.periods.find(p => p.id === periodId);
  const save = async (statusPengajuan, e) => {
    e.preventDefault(); if (busy) return; setBusy(true); setError('');
    try { await act('students.php', { action: 'submit_registration', nim, dosenPa: pa, statusPengajuan }); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const handleUpload = async (type, file) => {
    if (!file || busy) return;
    setBusy(true); setError('');
    try {
      if (type === 'komitmen' && !templateId) throw new Error('Pilih template komitmen terlebih dahulu.');
      const result = await upload(file, type, periodId);
      await act('students.php', { action: 'update_document', docType: type, document: { name: result.fileName, templateId } });
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  return <><section className="o-panel"><h2>{period?.name || 'Pilih periode OCEP'}</h2>{period && <p>Pendaftaran: {period.openRegDate} — {period.closeRegDate} · <Badge>{period.status}</Badge></p>}{reg && <p>Pengajuan <Badge>{reg.statusPengajuan}</Badge> · Administrasi <Badge>{reg.statusVerifAdmin}</Badge></p>}{reg?.catatanVerifAdmin && <div className="o-notice"><strong>Catatan pengelola</strong><p>{reg.catatanVerifAdmin}</p></div>}{!documentsOnly && <form className="o-form" onSubmit={e => save('draft', e)}><div className="o-form-grid"><Field label="NIM" required pattern="[0-9]{5,20}" maxLength={20} value={nim} disabled={!editable} onChange={e => setNim(e.target.value)} /><Field label="Nama dosen PA" required maxLength={140} value={pa} disabled={!editable} onChange={e => setPa(e.target.value)} /></div>{editable && <button className="o-btn" disabled={busy || !periodId}>{busy ? 'Menyimpan…' : 'Simpan draft'}</button>}<p>Draft belum masuk antrean verifikasi. Simpan draft, lengkapi berkas, lalu ajukan pendaftaran.</p></form>}</section><section className="o-panel"><h2>Template surat komitmen</h2><p>Unduh template, tanda tangani di luar aplikasi, lalu unggah berkas yang telah ditandatangani.</p>{data.templates.length ? <><Field label="Template yang digunakan">{id => <select id={id} value={templateId} onChange={e => setTemplateId(e.target.value)}><option value="">Pilih template</option>{data.templates.filter(t => t.isActive).map(t => <option key={t.id} value={t.id}>{t.title} · {t.version}</option>)}</select>}</Field>{data.templates.filter(t => t.isActive).map(t => <div className="o-feed" key={t.id}><strong>{t.title}</strong><p>{t.description}</p><button className="o-text-button" onClick={() => preview({ ...t, url: t.fileUrl })}>Lihat / unduh template</button></div>)}</> : <Empty title="Template belum tersedia">Pengelola perlu menyediakan template surat komitmen.</Empty>}</section><section className="o-panel"><h2>Dokumen pendaftaran</h2><Documents student={student} preview={preview} />{editable && <div className="o-uploads">{['ktm', 'jadwal', 'komitmen'].map(type => <label key={type} className={`o-upload ${!reg || busy ? 'disabled' : ''}`}><Upload size={16} /> Unggah {type}<input disabled={!reg || busy} type="file" accept={type === 'komitmen' ? '.pdf,.doc,.docx' : '.pdf,.jpg,.jpeg,.png,.webp'} onChange={e => { handleUpload(type, e.target.files?.[0]); e.target.value = ''; }} /></label>)}</div>}<p>PDF, JPG/PNG untuk KTM dan jadwal; PDF/DOCX untuk komitmen. Maksimal 10 MB per berkas.</p>{error && <ErrorState message={error} />}{!documentsOnly && reg && editable && <button className="o-btn primary" disabled={busy} onClick={e => run(() => save('diajukan', e))}><Send size={16} />{reg.statusVerifAdmin === 'revisi' ? 'Ajukan ulang pendaftaran' : 'Ajukan pendaftaran'}</button>}{reg && !editable && <p>Pendaftaran sedang diproses atau sudah ditempatkan. Anda akan dapat mengubah berkas jika diminta revisi.</p>}</section></>;
}

export function Profile({ me, act }) {
  return <section className="o-panel o-narrow"><h2>Informasi akun</h2><p>{me.email} · {me.nim !== '-' ? me.nim : 'NIM belum diisi'}</p><RecordForm key={me.id} initial={{ name: me.name, phone: me.phone }} fields={[{ key: 'name', label: 'Nama lengkap', maxLength: 140 }, { key: 'phone', label: 'Nomor telepon', type: 'tel' }]} onSubmit={values => act('students.php', { action: 'update_profile', ...values })} /></section>;
}
