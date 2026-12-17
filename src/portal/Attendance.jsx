import { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { API_BASE, upload, request } from '../portalData';
import { Badge, DataTable, Empty, ErrorState, Field } from './ui';

export default function Attendance({ data, me, periodId, act, importMode }) {
  const classes = data.classes.filter(c => c.periodId === periodId);
  const [classId, setClassId] = useState('');
  const [meetingId, setMeetingId] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [overwrite, setOverwrite] = useState(false);
  const [notes, setNotes] = useState({});
  const meetings = data.sessions.filter(s => s.classId === classId);
  const meeting = meetings.find(s => s.id === meetingId);
  const participants = data.registrations.filter(r => r.classId === classId);
  const attendance = data.attendance.filter(a => a.pertemuanId === meetingId);
  const canWrite = ['koordinator', 'mentor'].includes(me.role);
  const reset = () => { setParsedRows([]); setPreview(null); setOverwrite(false); setError(''); };
  const loadFile = async file => {
    if (!file || !meetingId || busy) return;
    setBusy(true); setError(''); setPreview(null); setOverwrite(false);
    try {
      const parsed = await upload(file, 'xlsx_absensi', periodId);
      const header = parsed.rows[0].map(h => String(h).toLowerCase().trim());
      const nim = header.indexOf('nim');
      const status = header.indexOf('status kehadiran');
      const note = header.indexOf('catatan evaluasi');
      if (nim < 0 || status < 0) throw new Error('Kolom NIM dan Status Kehadiran wajib tersedia. Gunakan template yang disediakan.');
      const rows = parsed.rows.slice(1).filter(r => r.some(c => String(c).trim())).map(r => ({ nim: String(r[nim] || ''), status: String(r[status] || ''), note: note >= 0 ? String(r[note] || '') : '' }));
      const result = await request('academic.php', { action: 'attendance_import', classId, meetingId, rows, preview: true }, periodId);
      setParsedRows(rows); setPreview(result);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const saveImport = async () => {
    if (busy) return; setBusy(true); setError('');
    try { await act('academic.php', { action: 'attendance_import', classId, meetingId, rows: parsedRows, confirmOverwrite: overwrite }); reset(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const mark = async (studentId, status) => {
    if (!status || busy) return; setBusy(true); setError('');
    try { await act('academic.php', { action: 'attendance_mark', classId, meetingId, studentId, status, note: notes[studentId] ?? attendance.find(a => a.studentId === studentId)?.note ?? '' }); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const excelUrl = template => `${API_BASE}/academic.php?action=export_xlsx&classId=${encodeURIComponent(classId)}&session=${encodeURIComponent(`Pertemuan ${meeting?.sessionNumber || 1}`)}&periodId=${encodeURIComponent(periodId)}&template=${template ? '1' : '0'}`;
  return <><section className="o-panel"><div className="o-form-grid"><Field label="Kelas">{id => <select id={id} value={classId} onChange={e => { setClassId(e.target.value); setMeetingId(''); reset(); }}><option value="">Pilih kelas</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Field><Field label="Pertemuan">{id => <select id={id} value={meetingId} onChange={e => { setMeetingId(e.target.value); reset(); }}><option value="">Pilih pertemuan</option>{meetings.map(s => <option key={s.id} value={s.id}>Pertemuan {s.sessionNumber}: {s.title} · {s.date}</option>)}</select>}</Field></div>{meetingId && canWrite && <div className="o-actions"><a className="o-btn" href={excelUrl(false)}><Download size={16} />Export rekap .xlsx</a><a className="o-btn" href={excelUrl(true)}><Download size={16} />Unduh template .xlsx</a><label className={`o-upload ${busy ? 'disabled' : ''}`}><Upload size={16} />{busy ? 'Memproses…' : 'Pilih Excel untuk preview'}<input type="file" disabled={busy} accept=".xlsx" onChange={e => { loadFile(e.target.files?.[0]); e.target.value = ''; }} /></label></div>}</section>{error && <ErrorState message={error} />}{!meetingId ? <Empty title="Pilih kelas dan pertemuan">Absensi hanya dapat dicatat pada pertemuan yang telah dibuat oleh Koordinator.</Empty> : <><section className="o-panel"><h2>{meeting?.title}</h2><p>{meeting?.date} · {attendance.length} dari {participants.length} peserta sudah dicatat.</p><DataTable rows={participants} columns={[{ key: 'nim', label: 'NIM' }, { key: 'name', label: 'Mahasiswa' }, { label: 'Kehadiran', render: r => {
    const a = attendance.find(a => a.studentId === r.userId);
    return canWrite ? <select aria-label={`Kehadiran ${r.name}`} disabled={busy} value={a?.statusCode || ''} onChange={e => mark(r.userId, e.target.value)}><option value="">Belum dicatat</option>{['hadir', 'izin', 'sakit', 'alpa'].map(s => <option key={s} value={s}>{s}</option>)}</select> : a ? <Badge>{a.statusCode}</Badge> : 'Belum dicatat';
  } }, { label: 'Catatan evaluasi', render: r => canWrite ? <div className="o-inline-note"><input aria-label={`Catatan ${r.name}`} maxLength={4000} value={notes[r.userId] ?? attendance.find(a => a.studentId === r.userId)?.note ?? ''} onChange={e => setNotes({ ...notes, [r.userId]: e.target.value })} /><button disabled={busy || !attendance.some(a => a.studentId === r.userId)} className="o-text-button" onClick={() => mark(r.userId, attendance.find(a => a.studentId === r.userId)?.statusCode)}>Simpan catatan</button></div> : attendance.find(a => a.studentId === r.userId)?.note || '—' }]} /></section>{preview && <section className="o-panel"><h2>Preview import Excel</h2><p>{preview.validCount} baris valid · {preview.failedCount} gagal · {preview.overwriteCount} data existing akan diperbarui.</p>{preview.errors.map((err, i) => <p key={i} className="o-error">{err}</p>)}<DataTable rows={preview.preview} rowKey="participantId" columns={[{ key: 'nim', label: 'NIM' }, { key: 'status', label: 'Kehadiran' }, { key: 'note', label: 'Catatan' }]} />{preview.overwriteCount > 0 && <label className="o-checkbox"><input type="checkbox" checked={overwrite} onChange={e => setOverwrite(e.target.checked)} />Saya mengonfirmasi pembaruan {preview.overwriteCount} data absensi existing.</label>}<button className="o-btn primary" disabled={busy || !preview.validCount || preview.failedCount > 0 || (preview.overwriteCount > 0 && !overwrite)} onClick={saveImport}>Simpan {preview.validCount} baris absensi</button></section>}{importMode && !preview && <div className="o-notice">Unduh template, isi status Hadir/Izin/Sakit/Alpa, lalu unggah untuk memeriksa baris sebelum menyimpan.</div>}</>}</>;
}
