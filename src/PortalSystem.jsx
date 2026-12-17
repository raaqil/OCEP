import { useCallback, useEffect, useRef, useState } from 'react';
import { Menu, X, LogOut, ChevronDown, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { getBasePath } from './router';
import { request, ROLE_LABELS } from './portalData';
import { MENUS } from './portal/menu';
import Auth from './portal/Auth';
import Dashboard from './portal/Dashboard';
import Registration, { Profile } from './portal/Registration';
import Resources, { CandidateForm } from './portal/Resources';
import Administration from './portal/Administration';
import Attendance from './portal/Attendance';
import { DataTable, DocumentPreviewModal, ErrorState, Footer, Modal, PageHeader, RecordForm, Skeleton } from './portal/ui';
import './portal.css';

const titles = { dashboard: 'Dashboard', registrations: 'Pendaftaran mahasiswa', selection: 'Monitoring hasil seleksi', periods: 'Periode OCEP', classes: 'Kelas dan mentor', placement: 'Penempatan peserta', groups: 'Kelompok diskusi', sessions: 'Jadwal pertemuan', materials: 'Materi pembelajaran', announcements: 'Pengumuman & Zoom', attendance: 'Absensi & laporan', templates: 'Template dokumen', completion: 'Kelulusan peserta', history: 'Riwayat OCEP', users: 'Manajemen pengguna & role', rolelogs: 'Riwayat perubahan role', profile: 'Profil saya', candidates: 'Input calon mahasiswa', registration: 'Pendaftaran program', documents: 'Dokumen saya', import: 'Import absensi' };
const descriptions = { dashboard: 'Informasi dan tindakan untuk periode yang dipilih.', registrations: 'Berkas yang diajukan, verifikasi administrasi, dan keputusan seleksi.', placement: 'Tempatkan peserta yang telah terverifikasi Valid dan Lolos seleksi.', history: 'Riwayat lintas periode tetap tersimpan.', users: 'Kelola akun dan kewenangan pengguna. Perubahan role dicatat dalam log.' };

export default function PortalSystem({ route, onNavigate }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [periodId, setPeriodId] = useState('');
  const [drawer, setDrawer] = useState(false);
  const sidebarRef = useRef(null);
  const [collapsed, setCollapsed] = useState(false);
  const [closedGroups, setClosedGroups] = useState({});
  const [form, setForm] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [document, setDocument] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const me = session?.user;
  const data = session?.data;
  const parts = route.split('/').filter(Boolean);
  const tab = parts[2] || 'dashboard';
  const menu = MENUS[me?.role] || [];
  const allowed = menu.some(m => m.id === tab) && (!parts[1] || parts[1] === me?.role);
  const go = id => { setDrawer(false); onNavigate(`/dashboard/${me.role}/${id}`); };
  const load = useCallback(async (id = '', signal) => {
    setError(''); setLoading(true);
    try {
      const result = await request('auth.php', null, id, signal);
      setSession(result.authenticated ? result : null);
      if (result.authenticated) {
        const selected = result.data.periods.some(p => p.id === id) ? id : result.data.activePeriod?.id || result.data.periods[0]?.id || '';
        setPeriodId(selected);
        sessionStorage.setItem('ocep_period', selected);
      }
    } catch (e) { if (e.name !== 'AbortError') setError(e.message); } finally { if (!signal?.aborted) setLoading(false); }
  }, []);
  useEffect(() => { const c = new AbortController(); load(sessionStorage.getItem('ocep_period') || '', c.signal); return () => c.abort(); }, [load]);
  useEffect(() => {
    if (!loading && !error && !me && route.startsWith('/dashboard')) onNavigate('/login', true);
    if (!loading && me && ['/login', '/register', '/dashboard'].includes(route)) onNavigate(`/dashboard/${me.role}/dashboard`, true);
  }, [loading, error, me?.id, me?.role, route, onNavigate]);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 5000); return () => clearTimeout(t); }, [notice]);
  useEffect(() => {
    if (!drawer) return;
    const previousFocus = window.document.activeElement;
    const overflow = window.document.body.style.overflow;
    window.document.body.style.overflow = 'hidden';
    sidebarRef.current?.querySelector('.o-mobile-close')?.focus();
    const listener = e => {
      if (e.key === 'Escape') setDrawer(false);
      if (e.key === 'Tab') {
        const elements = [...sidebarRef.current.querySelectorAll('a, button')].filter(el => el.offsetParent !== null);
        const first = elements[0], last = elements.at(-1);
        if (e.shiftKey && window.document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && window.document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', listener);
    return () => { window.removeEventListener('keydown', listener); window.document.body.style.overflow = overflow; previousFocus?.focus(); };
  }, [drawer]);
  const act = async (endpoint, body) => {
    try {
      const result = await request(endpoint, body, periodId);
      if (result.data) setSession(prev => ({ ...prev, data: result.data, user: result.user || result.data.users.find(u => u.id === prev.user.id) || prev.user }));
      if ('user' in result && !result.user) { setSession(null); onNavigate('/login'); }
      if (result.user && result.user.role !== me.role) onNavigate(`/dashboard/${result.user.role}/dashboard`, true);
      if (!periodId && result.data?.activePeriod?.id) setPeriodId(result.data.activePeriod.id);
      setNotice(result.message || 'Perubahan berhasil disimpan.');
      return result;
    } catch (e) { if (e.status === 401) { setSession(null); onNavigate('/login'); } throw e; }
  };
  const run = async fn => { setError(''); try { await fn(); } catch (e) { setError(e.message); } };
  const logout = () => run(async () => { await request('auth.php', { action: 'logout' }); setSession(null); sessionStorage.removeItem('ocep_profile_draft'); localStorage.removeItem('ocep_portal_data_v4'); sessionStorage.removeItem('ocep_portal_session_v4'); onNavigate('/login'); });
  const confirm = (text, execute) => { setConfirmError(''); setConfirmation({ text, execute }); };
  if (loading && !data) return <div className="o-app"><main className="o-loading"><Skeleton /></main></div>;
  if (!me) return error ? <div className="o-app o-loading"><ErrorState message={error} retry={() => load()} /></div> : <Auth key={route} register={route === '/register'} navigate={onNavigate} onLogin={result => { setSession(result); setPeriodId(result.data.activePeriod?.id || ''); onNavigate(`/dashboard/${result.user.role}/dashboard`); }} />;
  let content;
  const props = { data, me, periodId, act, preview: setDocument, edit: setForm, confirm, run };
  if (!allowed) content = <ErrorState message="Halaman ini tidak tersedia untuk peran Anda." retry={() => go('dashboard')} />;
  else if (tab === 'dashboard') content = <Dashboard {...props} go={go} />;
  else if (['registration', 'documents'].includes(tab)) content = <Registration key={`${me.id}-${periodId}-${tab}`} {...props} documentsOnly={tab === 'documents'} />;
  else if (tab === 'profile') content = <Profile {...props} />;
  else if (tab === 'candidates') content = <CandidateForm {...props} />;
  else if (['attendance', 'import'].includes(tab)) content = <Attendance key={`${periodId}-${tab}`} {...props} importMode={tab === 'import'} />;
  else if (['periods', 'classes', 'groups', 'sessions', 'materials', 'templates', 'announcements'].includes(tab)) content = <><Resources tab={tab} {...props} />{tab === 'groups' && <section className="o-panel"><h2>Atur anggota kelompok</h2><Administration tab="groupPlacement" {...props} /></section>}</>;
  else content = <Administration tab={tab} {...props} />;
  const groups = [...new Set(menu.map(m => m.group))];
  return <div className={`o-app ${collapsed ? 'sidebar-collapsed' : ''}`}><a className="o-skip" href="#portal-main">Menuju konten</a>{drawer && <button className="o-drawer-overlay" aria-label="Tutup navigasi" onClick={() => setDrawer(false)} />}<aside ref={sidebarRef} className={`o-sidebar ${drawer ? 'open' : ''}`} aria-label="Navigasi utama"><a className="o-brand" href={`${getBasePath()}/`}><img src={`${getBasePath()}/assets/budi_luhur.png`} width="38" height="38" alt="Universitas Budi Luhur" /><div><strong>OCEP</strong><small>Ruang Pembelajaran</small></div></a><button className="o-mobile-close o-icon" onClick={() => setDrawer(false)} aria-label="Tutup menu"><X size={20} /></button><nav>{groups.map(group => <section key={group}><button className="o-nav-group" aria-expanded={!closedGroups[group]} onClick={() => setClosedGroups({ ...closedGroups, [group]: !closedGroups[group] })}><span>{group}</span><ChevronDown size={12} /></button>{!closedGroups[group] && menu.filter(m => m.group === group).map(({ id, label, icon: Icon }) => <button key={id} title={collapsed ? label : undefined} aria-current={allowed && tab === id ? 'page' : undefined} onClick={() => go(id)}><Icon size={19} /><span>{label}</span></button>)}</section>)}</nav><div className="o-sidebar-bottom"><button onClick={logout}><LogOut size={18} /><span>Keluar</span></button><button className="o-collapse" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}>{collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}<span>Perkecil menu</span></button></div></aside><div className="o-workspace"><header className="o-header"><button className="o-icon o-mobile-toggle" onClick={() => setDrawer(true)} aria-label="Buka navigasi" aria-expanded={drawer}><Menu size={22} /></button><div className="o-breadcrumb">OCEP <span>/</span> <strong>{titles[tab] || 'Halaman'}</strong></div><details className="o-account"><summary><span className="o-avatar">{me.name.split(' ').map(p => p[0]).slice(0, 2).join('')}</span><span><strong>{me.name}</strong><small>{ROLE_LABELS[me.role]}</small></span><ChevronDown size={14} /></summary><div><button onClick={() => go('profile')}>Profil saya</button><button onClick={logout}>Keluar</button></div></details></header><main id="portal-main" className="o-main" tabIndex={-1}><PageHeader title={titles[tab] || 'Halaman tidak ditemukan'} description={descriptions[tab]}><label className="o-period-filter"><span>Periode</span><select aria-label="Filter periode OCEP" value={periodId} disabled={loading} onChange={e => { setPeriodId(e.target.value); load(e.target.value); }}>{data.periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button className="o-icon" title="Perbarui data" aria-label="Perbarui data" disabled={loading} onClick={() => load(periodId)}><RefreshCw size={17} /></button></PageHeader>{error && <ErrorState message={error} />}{loading ? <Skeleton /> : content}</main><Footer /></div>{notice && <div className="o-toast" role="status">{notice}<button aria-label="Tutup pemberitahuan" onClick={() => setNotice('')}><X size={16} /></button></div>}{form && <Modal title={form.title} onClose={() => setForm(null)}><RecordForm fields={form.fields} initial={form.initial} onSubmit={async values => { await form.submit(values); setForm(null); }} /></Modal>}{confirmation && <Modal title="Konfirmasi perubahan" onClose={() => !confirming && setConfirmation(null)}><p>{confirmation.text}</p>{confirmError && <ErrorState message={confirmError} />}<div className="o-actions"><button className="o-btn" disabled={confirming} onClick={() => setConfirmation(null)}>Batal</button><button className="o-btn primary" disabled={confirming} onClick={async () => { setConfirming(true); try { await confirmation.execute(); setConfirmation(null); } catch (e) { setConfirmError(e.message); } finally { setConfirming(false); } }}>{confirming ? 'Memproses…' : 'Konfirmasi'}</button></div></Modal>}{document && <DocumentPreviewModal doc={document} onClose={() => setDocument(null)} />}</div>;
}
