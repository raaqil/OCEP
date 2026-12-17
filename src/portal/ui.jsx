import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Search, X, FileText, AlertCircle } from 'lucide-react';
import { fileUrl } from '../portalData';

export function Footer() {
  return <footer className="o-footer">© {new Date().getFullYear()} OCEP <span>Universitas Budi Luhur</span></footer>;
}

export function Field({ label, children, hint, ...props }) {
  const id = useId();
  return <div className="o-field"><label htmlFor={id}>{label}{props.required && <span aria-hidden="true"> *</span>}</label>{children ? children(id) : <input id={id} {...props} />}{hint && <small>{hint}</small>}</div>;
}

export function Badge({ children }) {
  const label = String(children ?? 'Belum tersedia').replaceAll('_', ' ');
  return <span className={`o-badge ${['valid', 'lolos', 'lulus', 'aktif', 'hadir', 'pendaftaran'].includes(children) ? 'positive' : ['ditolak', 'tidak_lolos', 'revisi', 'alpa'].includes(children) ? 'attention' : ''}`}>{label}</span>;
}

export function Empty({ title = 'Belum ada data', children }) {
  return <div className="o-empty"><FileText size={28} aria-hidden="true" /><h3>{title}</h3><p>{children || 'Data akan tampil di sini setelah tersedia.'}</p></div>;
}

export function ErrorState({ message, retry }) {
  return <div className="o-error" role="alert"><AlertCircle size={18} /><span>{message}</span>{retry && <button onClick={retry}>Coba kembali</button>}</div>;
}

export function Skeleton() {
  return <div className="o-skeleton" role="status" aria-label="Memuat data"><div /><div /><div /></div>;
}

export function PageHeader({ title, description, children }) {
  return <div className="o-page-header"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{children && <div className="o-actions">{children}</div>}</div>;
}

export function Modal({ title, children, onClose }) {
  const ref = useRef();
  const heading = useId();
  useEffect(() => {
    const oldFocus = document.activeElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current.showModal();
    return () => { document.body.style.overflow = oldOverflow; oldFocus?.focus(); };
  }, []);
  return <dialog ref={ref} className="o-modal" aria-labelledby={heading} onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}><div className="o-modal-header"><h2 id={heading}>{title}</h2><button className="o-icon" onClick={onClose} aria-label="Tutup dialog"><X size={20} /></button></div><div className="o-modal-body">{children}</div></dialog>;
}

export function DocumentPreviewModal({ doc, onClose }) {
  const url = fileUrl(doc.url || doc.fileUrl || '');
  const name = doc.name || doc.fileName || '';
  const preview = /\.(pdf|png|jpe?g|webp)$/i.test(name);
  return <Modal title={doc.title || name} onClose={onClose}><p>Berkas asli yang diunggah. Jika belum tersedia, hubungi pengelola.</p>{preview && <iframe className="o-document-frame" title={name} src={url} />}<a className="o-btn" href={`${url}&download=1`}>Unduh berkas</a></Modal>;
}

export function DataTable({ rows, columns, rowKey = 'id', searchLabel = 'Cari data' }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: '', direction: 1 });
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('');
  const statusColumn = columns.find(c => c.key && /status|role/i.test(c.key));
  const statusValues = statusColumn ? [...new Set(rows.map(r => r[statusColumn.key]).filter(v => typeof v === 'string' && v))] : [];
  useEffect(() => { setPage(1); }, [query, filter, rows]);
  const filtered = useMemo(() => {
    let list = rows.filter(r => (!filter || r[statusColumn?.key] === filter) && columns.some(c => c.key && String(r[c.key] ?? '').toLowerCase().includes(query.toLowerCase())));
    if (sort.key) list = [...list].sort((a, b) => String(a[sort.key] ?? '').localeCompare(String(b[sort.key] ?? ''), 'id', { numeric: true }) * sort.direction);
    return list;
  }, [rows, columns, query, sort, filter]);
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const current = Math.min(page, pages);
  return <div className="o-table-panel"><div className="o-table-tools"><label className="o-search"><Search size={17} /><input aria-label={searchLabel} placeholder={searchLabel} value={query} onChange={e => setQuery(e.target.value)} /></label>{statusValues.length > 1 && <select className="o-status-filter" aria-label={`Filter ${statusColumn.label}`} value={filter} onChange={e => setFilter(e.target.value)}><option value="">Semua {statusColumn.label.toLowerCase()}</option>{statusValues.map(v => <option key={v} value={v}>{v.replaceAll("_", " ")}</option>)}</select>}<span>{filtered.length} data</span></div>{!filtered.length ? <Empty title="Data belum ditemukan">Coba kata kunci lain atau periksa filter periode.</Empty> : <div className="o-table-scroll" tabIndex={0} role="region" aria-label="Tabel data, dapat digulir"><table><thead><tr>{columns.map((c, i) => <th key={c.key || i} scope="col">{c.key ? <button onClick={() => setSort({ key: c.key, direction: sort.key === c.key ? -sort.direction : 1 })}>{c.label}{sort.key === c.key && (sort.direction > 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</button> : c.label}</th>)}</tr></thead><tbody>{filtered.slice((current - 1) * 10, current * 10).map((r, i) => <tr key={r[rowKey] || i}>{columns.map((c, j) => <td key={c.key || j}>{c.render ? c.render(r) : r[c.key] ?? '—'}</td>)}</tr>)}</tbody></table></div>}<div className="o-pagination"><span>Halaman {current} dari {pages}</span><div><button disabled={current === 1} onClick={() => setPage(current - 1)}>Sebelumnya</button><button disabled={current === pages} onClick={() => setPage(current + 1)}>Berikutnya</button></div></div></div>;
}

export function RecordForm({ fields, initial = {}, onSubmit, submitLabel = 'Simpan', busy = false }) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  return <form className="o-form" onSubmit={async e => {
    e.preventDefault(); if (saving || busy) return; setSaving(true); setError('');
    try { await onSubmit(values); } catch (e) { setError(e.message); } finally { setSaving(false); }
  }}>{fields.map(f => <Field key={f.key} label={f.label} required={f.required !== false} hint={f.hint}>{id => f.options ? <select id={id} required={f.required !== false} value={values[f.key] ?? ''} onChange={e => setValues({ ...values, [f.key]: e.target.value })}><option value="">Pilih {f.label.toLowerCase()}</option>{f.options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}</select> : f.type === 'textarea' ? <textarea id={id} required={f.required !== false} value={values[f.key] ?? ''} onChange={e => setValues({ ...values, [f.key]: e.target.value })} /> : <input id={id} type={f.type || 'text'} required={f.required !== false} min={f.min} minLength={f.minLength} maxLength={f.maxLength || 255} value={f.type === 'file' ? undefined : values[f.key] ?? ''} accept={f.accept} onChange={e => setValues({ ...values, [f.key]: f.type === 'file' ? e.target.files?.[0] : e.target.value })} />}</Field>)}{error && <ErrorState message={error} />}<button className="o-btn primary" disabled={saving || busy}>{saving ? 'Menyimpan…' : submitLabel}</button></form>;
}
