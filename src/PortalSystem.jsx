import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Filter,
  FolderPlus,
  GraduationCap,
  History,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import CredentialsView from './CredentialsView';
import DocumentPreviewModal from './DocumentPreviewModal';
import { exportRowsToXlsx, parseXlsxFileClient } from './xlsxUtils';
import {
  INITIAL_PORTAL_DATA,
  ROLE_LABELS,
  apiCheckSession,
  apiLogin,
  apiLogout,
  apiRegister,
  apiResetDemo,
  apiVerifyStudent,
  apiSetCompletionStatus,
  apiSetSelectionStatus,
  apiAssignClass,
  apiAssignGroup,
  apiAddCandidate,
  apiUpdateProfile,
  apiUpdateDocument,
  apiSubmitRegistration,
  apiCreatePeriod,
  apiUpdatePeriod,
  apiDeletePeriod,
  apiUpdatePeriodStatus,
  apiCreateClass,
  apiUpdateClass,
  apiUpdateClassQuota,
  apiDeleteClass,
  apiCreateAnnouncement,
  apiDeleteAnnouncement,
  apiCreateTemplate,
  apiToggleTemplate,
  apiDeleteTemplate,
  apiCreateGroup,
  apiDeleteGroup,
  apiCreateMaterial,
  apiDeleteMaterial,
  apiCreateSession,
  apiMarkAttendance,
  apiImportAttendance,
  apiUploadAttendanceXlsx,
  apiChangeUserRole,
  apiCreateUser,
  apiToggleUserActive,
  clearProfileDraft,
  fetchPortalDataFromMySQL,
  getStudentCertificateNumber,
  getStudentRegNumber,
  loadPortalData,
  loadPortalSession,
  loadProfileDraft,
  savePortalData,
  savePortalSession,
  saveProfileDraft,
  uploadFileToServer,
} from './portalData';

const DEMO_ACCOUNTS = [
  {
    role: 'koordinator',
    label: 'Koordinator',
    userId: 'u-koord-1',
    email: 'koordinator@budiluhur.ac.id',
    desc: 'Periode, Verifikasi Berkas, Kelas & Plotting, Materi, User, Kelulusan',
  },
  {
    role: 'kaprodi',
    label: 'Kaprodi',
    userId: 'u-kaprodi-1',
    email: 'kaprodi@budiluhur.ac.id',
    desc: 'Seleksi Akademik (Lolos/Tidak Lolos) & Input Rekomendasi Prodi',
  },
  {
    role: 'mentor',
    label: 'Mentor / Pengajar',
    userId: 'u-mentor-1',
    email: 'mentor@budiluhur.ac.id',
    desc: 'Kelompok Diskusi, Pertemuan & Absensi Interaktif (.xlsx)',
  },
  {
    role: 'mahasiswa',
    label: 'Mahasiswa',
    userId: 'u-mhs-1',
    email: '2211500142@student.budiluhur.ac.id',
    desc: 'Pengumuman Zoom, Pendaftaran Multi-Periode, Materi & Profil',
  },
];

const DEFAULT_TAB_BY_ROLE = {
  mahasiswa: 'mhs-dashboard',
  koordinator: 'krd-dashboard',
  kaprodi: 'kpd-pendaftar',
  mentor: 'mtr-dashboard',
};

const NAV_ITEMS_BY_ROLE = {
  mahasiswa: [
    { id: 'mhs-dashboard', label: 'Dashboard & Pengumuman', icon: LayoutDashboard },
    { id: 'mhs-pendaftaran', label: 'Formulir Pendaftaran', icon: FileCheck },
    { id: 'mhs-materi', label: 'Materi & Kelas Saya', icon: BookOpen },
    { id: 'mhs-profil', label: 'Profil & Dokumen Pribadi', icon: Edit3 },
  ],
  koordinator: [
    { id: 'krd-dashboard', label: 'Dashboard Monitoring', icon: LayoutDashboard },
    { id: 'krd-periode', label: 'Periode & Template', icon: Calendar },
    { id: 'krd-verifikasi', label: 'Verifikasi Administrasi', icon: ShieldCheck },
    { id: 'krd-kelas', label: 'Kelas, Kuota & Plotting', icon: Layers },
    { id: 'krd-materi-zoom', label: 'Materi & Zoom', icon: Video },
    { id: 'krd-kelulusan', label: 'Penetapan Kelulusan', icon: Award },
    { id: 'krd-users', label: 'Manajemen User & Role', icon: Users },
  ],
  kaprodi: [
    { id: 'kpd-pendaftar', label: 'Data Pendaftar & Seleksi', icon: GraduationCap },
    { id: 'kpd-input', label: 'Input Mahasiswa Prodi', icon: UserPlus },
  ],
  mentor: [
    { id: 'mtr-dashboard', label: 'Dashboard Kelas Tugas', icon: LayoutDashboard },
    { id: 'mtr-kelompok', label: 'Kelompok Diskusi', icon: Users },
    { id: 'mtr-absensi', label: 'Pertemuan & Absensi (.xlsx)', icon: ClipboardCheck },
  ],
};

function StatusBadge({ status, label }) {
  const raw = String(status || label || '').toLowerCase().trim();
  const display = label || status || '-';

  let colorClass = 'bg-slate-100 text-slate-700 border-slate-300';
  if (raw === 'draft' || raw === 'selesai') {
    colorClass = 'bg-slate-100 text-slate-700 border-slate-300';
  } else if (
    raw === 'diajukan' ||
    raw === 'menunggu' ||
    raw === 'menunggu verifikasi' ||
    raw === 'pendaftaran'
  ) {
    colorClass = 'bg-amber-50 text-amber-800 border-amber-300';
  } else if (
    raw === 'valid' ||
    raw === 'terverifikasi' ||
    raw === 'lolos' ||
    raw === 'lulus' ||
    raw === 'hadir' ||
    raw === 'berjalan' ||
    raw === 'aktif'
  ) {
    colorClass = 'bg-emerald-50 text-emerald-800 border-emerald-300';
  } else if (
    raw === 'revisi' ||
    raw === 'perlu revisi' ||
    raw === 'izin' ||
    raw === 'sakit'
  ) {
    colorClass = 'bg-orange-50 text-orange-800 border-orange-300';
  } else if (
    raw === 'ditolak' ||
    raw === 'tidak_lolos' ||
    raw === 'tidak lolos' ||
    raw === 'tidak_lulus' ||
    raw === 'tidak lulus' ||
    raw === 'alpa' ||
    raw === 'ditutup' ||
    raw === 'nonaktif'
  ) {
    colorClass = 'bg-rose-50 text-rose-800 border-rose-300';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${colorClass}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-75" />
      {display}
    </span>
  );
}

function ConfirmModal({ modal, onClose }) {
  if (!modal) return null;
  const isDanger = modal.variant === 'danger';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isDanger ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
              }`}
            >
              {isDanger ? <AlertTriangle size={20} /> : <ShieldCheck size={20} />}
            </div>
            <h3 className="text-base font-bold text-slate-900">{modal.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
          >
            <X size={18} />
          </button>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed mb-6">{modal.message}</p>
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              modal.onConfirm?.();
              onClose();
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition ${
              isDanger
                ? 'bg-[#e91637] hover:bg-[#cc102f]'
                : 'bg-[#15569d] hover:bg-[#0d3b6c]'
            }`}
          >
            {modal.confirmLabel || 'Ya, Lanjutkan'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PortalSystem({
  route = '/login',
  initialMode,
  onNavigate,
  onClose,
}) {
  const [data, setData] = useState(() => loadPortalData());
  const [dbConnected, setDbConnected] = useState(false);
  const [dbSyncing, setDbSyncing] = useState(false);
  const savedSession = loadPortalSession();

  const getInitialMode = () => {
    if (route === '/dashboard') return 'dashboard';
    if (route === '/register') return 'register';
    if (route === '/login') return 'login';
    return initialMode || savedSession?.mode || 'login';
  };

  const [mode, setModeState] = useState(getInitialMode);
  const [currentUserId, setCurrentUserId] = useState(() => savedSession?.currentUserId || null);
  const [activeTab, setActiveTab] = useState(() => savedSession?.activeTab || 'mhs-dashboard');
  const [toast, setToast] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [inspectStudentCredId, setInspectStudentCredId] = useState(null);

  // Modal Periksa Berkas (Koordinator) & Modal Seleksi Akademik (Kaprodi)
  const [verifyModalStudentId, setVerifyModalStudentId] = useState(null);
  const [verifyNoteInput, setVerifyNoteInput] = useState('');
  const [seleksiModalStudentId, setSeleksiModalStudentId] = useState(null);
  const [seleksiNoteInput, setSeleksiNoteInput] = useState('');

  // Login state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Standalone Registration page state
  const [regForm, setRegForm] = useState({
    nim: '',
    name: '',
    email: '',
    phone: '',
    dosenPa: '',
    password: 'password123',
    statusPengajuan: 'diajukan',
    ktmFile: null,
    jadwalFile: null,
    komitmenFile: null,
    komitmenStatement:
      'Saya berkomitmen mengikuti seluruh kegiatan OCEP hingga tuntas, hadir tepat waktu di setiap sesi, serta menjaga nama baik Universitas Budi Luhur.',
  });

  // Mahasiswa Multi-Period Registration & Profile Form state
  const [selectedPeriodId, setSelectedPeriodId] = useState(
    () => data.activePeriod?.id || 'prd-2026-b1'
  );
  const [mhsCommitmentInput, setMhsCommitmentInput] = useState('');

  // Koordinator forms
  const [editingPeriodId, setEditingPeriodId] = useState(null);
  const [newPeriodForm, setNewPeriodForm] = useState({
    name: '',
    openRegDate: '2026-10-01',
    closeRegDate: '2026-10-31',
    startDate: '2026-11-01',
    endDate: '2026-12-20',
    status: 'pendaftaran',
  });
  const [newTemplateForm, setNewTemplateForm] = useState({
    title: '',
    category: 'Template Komitmen',
    version: 'v1.0',
    description: '',
    file: null,
  });
  const [verifFilter, setVerifFilter] = useState('all');
  const [verifSearch, setVerifSearch] = useState('');

  const [newClassForm, setNewClassForm] = useState({
    periodId: 'prd-2026-b1',
    name: '',
    day: 'Sabtu',
    time: '09:00 - 11:00 WIB',
    mentorId: 'u-mentor-1',
    quota: 25,
    zoomLink: 'https://zoom.us/j/98234112098',
    level: 'Intermediate Conversational',
  });
  const [editingClassId, setEditingClassId] = useState(null);
  const [plotTargetClassId, setPlotTargetClassId] = useState('cls-1');

  const [newMaterialForm, setNewMaterialForm] = useState({
    title: '',
    category: 'English Conversation',
    classId: 'cls-1',
    description: '',
    file: null,
  });
  const [newAnnouncementForm, setNewAnnouncementForm] = useState({
    title: '',
    date: '',
    zoomLink: '',
    meetingId: '',
    passcode: '',
    periodId: 'all',
    targetClass: 'Semua Kelas',
    note: '',
  });

  const [kelulusanPeriodFilter, setKelulusanPeriodFilter] = useState('all');
  const [kelulusanStatusFilter, setKelulusanStatusFilter] = useState('all');
  const [kelulusanNotes, setKelulusanNotes] = useState({});

  const [newUserForm, setNewUserForm] = useState({
    nim: '',
    name: '',
    email: '',
    phone: '',
    role: 'mahasiswa',
    password: 'password123',
  });

  // Kaprodi filters & forms
  const [kpdPeriodFilter, setKpdPeriodFilter] = useState('all');
  const [kpdAngkatanFilter, setKpdAngkatanFilter] = useState('all');
  const [kpdDosenFilter, setKpdDosenFilter] = useState('all');
  const [kpdStatusFilter, setKpdStatusFilter] = useState('all');
  const [kpdCandidateForm, setKpdCandidateForm] = useState({
    nim: '',
    name: '',
    email: '',
    phone: '',
    dosenPa: '',
    selectionStatus: 'Lolos',
    note: 'Mahasiswa rekomendasi unggulan Program Studi.',
  });

  // Mentor states & forms
  const [mentorClassFilter, setMentorClassFilter] = useState('cls-1');
  const [newGroupForm, setNewGroupForm] = useState({
    name: '',
    classId: 'cls-1',
    quota: 10,
    waLink: 'https://chat.whatsapp.com/',
    topic: '',
    facilitator: '',
  });
  const [newSessionForm, setNewSessionForm] = useState({
    classId: 'cls-1',
    sessionNumber: 3,
    title: '',
    date: new Date().toISOString().slice(0, 10),
    zoomLink: 'https://zoom.us/j/98234112098',
  });
  const [attendanceSession, setAttendanceSession] = useState('Pertemuan 1');
  const [attendanceDate, setAttendanceDate] = useState('2026-10-12');
  const [attendanceNotes, setAttendanceNotes] = useState({});

  const setMode = (nextMode, syncUrl = true) => {
    setModeState(nextMode);
    if (syncUrl && onNavigate) {
      if (nextMode === 'dashboard') onNavigate('/dashboard');
      else if (nextMode === 'register') onNavigate('/register');
      else if (nextMode === 'login') onNavigate('/login');
    }
  };

  useEffect(() => {
    if (route === '/dashboard' && mode !== 'dashboard') {
      setModeState('dashboard');
    } else if (route === '/register' && mode !== 'register') {
      setModeState('register');
    } else if (route === '/login' && mode !== 'login') {
      setModeState('login');
    }
  }, [route]);

  const currentUser = data.users.find((u) => u.id === currentUserId) || null;
  const students = useMemo(
    () => data.users.filter((u) => u.role === 'mahasiswa'),
    [data.users]
  );
  const mentors = useMemo(
    () => data.users.filter((u) => u.role === 'mentor'),
    [data.users]
  );
  const inspectedStudent = data.users.find((u) => u.id === inspectStudentCredId) || null;
  const verifyModalStudent = data.users.find((u) => u.id === verifyModalStudentId) || null;
  const seleksiModalStudent = data.users.find((u) => u.id === seleksiModalStudentId) || null;

  const [profileForm, setProfileForm] = useState(() => {
    const draft = loadProfileDraft();
    if (draft) return draft;
    return currentUser
      ? {
          nim: currentUser.nim || '',
          name: currentUser.name || '',
          email: currentUser.email || '',
          phone: currentUser.phone || '',
          dosenPa: currentUser.dosenPa || '',
        }
      : { nim: '', name: '', email: '', phone: '', dosenPa: '' };
  });

  useEffect(() => {
    if (currentUser && currentUser.role === 'mahasiswa') {
      setProfileForm({
        nim: currentUser.nim || '',
        name: currentUser.name || '',
        email: currentUser.email || '',
        phone: currentUser.phone || '',
        dosenPa: currentUser.dosenPa || '',
      });
      setMhsCommitmentInput(
        currentUser.documents?.komitmen?.statement ||
          'Saya berkomitmen mengikuti seluruh rangkaian kegiatan pertukaran budaya dan bahasa Inggris OCEP hingga selesai dengan penuh tanggung jawab.'
      );
      if (currentUser.id_periode) {
        setSelectedPeriodId(currentUser.id_periode);
      }
    }
  }, [currentUser?.id]);

  useEffect(() => {
    saveProfileDraft(profileForm);
  }, [profileForm]);

  useEffect(() => {
    savePortalSession({ mode, currentUserId, activeTab });
  }, [mode, currentUserId, activeTab]);

  useEffect(() => {
    if (route === '/dashboard' && !currentUserId && !savedSession?.currentUserId) {
      setMode('login');
      if (onNavigate) onNavigate('/login', true);
    }
  }, [route, currentUserId]);

  // Ensure activeTab matches current user's role
  useEffect(() => {
    if (!currentUser) return;
    const roleItems = NAV_ITEMS_BY_ROLE[currentUser.role] || [];
    if (!roleItems.some((item) => item.id === activeTab)) {
      setActiveTab(DEFAULT_TAB_BY_ROLE[currentUser.role] || 'mhs-dashboard');
    }
  }, [currentUser?.role, currentUser?.id]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3800);
  };

  const updateData = (updater) => {
    setData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      savePortalData(next);
      return next;
    });
  };

  const refreshFromMySQL = async (silent = false) => {
    setDbSyncing(true);
    const sessionRes = await apiCheckSession();
    setDbSyncing(false);
    if (sessionRes.authenticated && sessionRes.data) {
      setDbConnected(true);
      setData(sessionRes.data);
      if (sessionRes.user) {
        setCurrentUserId(sessionRes.user.id);
        if (route === '/dashboard') {
          setMode('dashboard');
        }
      }
      if (!silent) {
        showToast('Data tersinkronisasi dengan MySQL XAMPP (ocep_db)!');
      }
      return;
    }

    const res = await fetchPortalDataFromMySQL();
    if (res.connected && res.data) {
      setDbConnected(true);
      setData(res.data);
      if (!silent) {
        showToast('Terhubung ke Database MySQL XAMPP (ocep_db)!');
      }
    } else {
      setDbConnected(false);
      if (!silent) {
        showToast('Mode Prototipe Interaktif Aktif (Penyimpanan Terpusat Lokal).');
      }
    }
  };

  useEffect(() => {
    refreshFromMySQL(true);
  }, []);

  // ============================================================================
  // AUTH & ROLE SWITCHING HANDLERS
  // ============================================================================
  const handleQuickRoleSwitch = async (role, specificUserId = null) => {
    const targetUser =
      (specificUserId && data.users.find((u) => u.id === specificUserId)) ||
      data.users.find((u) => u.role === role);

    if (!targetUser) return;
    setCurrentUserId(targetUser.id);
    setActiveTab(DEFAULT_TAB_BY_ROLE[targetUser.role] || 'mhs-dashboard');
    setMode('dashboard');
    setLoginError('');

    const res = await apiLogin(targetUser.email || targetUser.nim, 'password123');
    if (res.ok && res.data) {
      setDbConnected(true);
      setData(res.data);
    }
    showToast(`Berpindah peran ke ${ROLE_LABELS[targetUser.role]} (${targetUser.name})`);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    const identifier = loginIdentifier.trim();
    if (!identifier || !loginPassword) {
      setLoginError('Masukkan Email / NIM / ID dan Password.');
      return;
    }

    const res = await apiLogin(identifier, loginPassword);
    if (res.ok && res.user) {
      setDbConnected(true);
      if (res.data) setData(res.data);
      setCurrentUserId(res.user.id);
      setActiveTab(DEFAULT_TAB_BY_ROLE[res.user.role] || 'mhs-dashboard');
      setMode('dashboard');
      showToast(`Selamat datang, ${res.user.name}!`);
      return;
    }

    // Fallback check against local centralized store
    const found = data.users.find(
      (u) =>
        u.email?.toLowerCase() === identifier.toLowerCase() ||
        u.nim?.toLowerCase() === identifier.toLowerCase()
    );
    if (found && (found.password === loginPassword || loginPassword === 'password123')) {
      if (found.isActive === false) {
        setLoginError('Akun Anda sedang dinonaktifkan oleh Koordinator.');
        return;
      }
      setCurrentUserId(found.id);
      setActiveTab(DEFAULT_TAB_BY_ROLE[found.role] || 'mhs-dashboard');
      setMode('dashboard');
      showToast(`Selamat datang, ${found.name}!`);
      return;
    }

    setLoginError(res.error || 'Kredensial tidak valid. Gunakan tombol Akses Cepat 1-Klik di bawah untuk demo.');
  };

  const handleLogout = async () => {
    await apiLogout();
    setCurrentUserId(null);
    setMode('login');
    showToast('Anda telah keluar dari sesi portal.');
  };

  const handleResetDemoData = () => {
    setConfirmModal({
      title: 'Reset Seluruh Data Demo OCEP?',
      message:
        'Tindakan ini akan mengembalikan ke-13 tabel entitas OCEP (pendaftaran, verifikasi, seleksi Kaprodi, kelas, kelompok, materi, dan absensi) ke kondisi awal.',
      confirmLabel: 'Reset Demo Data',
      variant: 'danger',
      onConfirm: async () => {
        const res = await apiResetDemo();
        if (res.ok && res.data) {
          setData(res.data);
          setDbConnected(true);
        } else {
          setData(INITIAL_PORTAL_DATA);
          savePortalData(INITIAL_PORTAL_DATA);
        }
        showToast('Seluruh data demo OCEP berhasil di-reset ke kondisi awal!');
      },
    });
  };

  // ============================================================================
  // MAHASISWA ACTIONS
  // ============================================================================
  const handleStandaloneRegister = async (e, submitStatus = 'diajukan') => {
    if (e) e.preventDefault();
    if (!regForm.nim.trim() || !regForm.name.trim() || !regForm.email.trim()) {
      showToast('NIM, Nama Lengkap, dan Email Kampus wajib diisi.', 'error');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const [ktmMeta, jadwalMeta, komitmenMeta] = await Promise.all([
      regForm.ktmFile
        ? uploadFileToServer(regForm.ktmFile, 'ktm')
        : Promise.resolve({ name: `KTM_${regForm.nim.trim()}.pdf`, uploadedAt: today, size: '380 KB' }),
      regForm.jadwalFile
        ? uploadFileToServer(regForm.jadwalFile, 'jadwal')
        : Promise.resolve({ name: `Jadwal_${regForm.nim.trim()}.pdf`, uploadedAt: today, size: '290 KB' }),
      regForm.komitmenFile
        ? uploadFileToServer(regForm.komitmenFile, 'komitmen')
        : Promise.resolve({ name: `Surat_Komitmen_${regForm.nim.trim()}.pdf`, uploadedAt: today, size: '450 KB' }),
    ]);

    const res = await apiRegister({
      nim: regForm.nim.trim(),
      name: regForm.name.trim(),
      email: regForm.email.trim(),
      phone: regForm.phone.trim(),
      dosenPa: regForm.dosenPa.trim() || '-',
      password: regForm.password || 'password123',
      statusPengajuan: submitStatus,
      komitmenStatement: regForm.komitmenStatement,
      documents: {
        ktm: ktmMeta,
        jadwal: jadwalMeta,
        komitmen: { ...komitmenMeta, statement: regForm.komitmenStatement },
      },
    });

    if (res.ok && res.user) {
      if (res.data) setData(res.data);
      setCurrentUserId(res.user.id);
      setActiveTab('mhs-pendaftaran');
      setMode('dashboard');
      showToast(res.message || 'Registrasi berhasil!');
      return;
    }

    // Local store fallback
    const newId = `u-mhs-${Date.now()}`;
    const suffix = regForm.nim.trim().slice(-4).padStart(4, '0');
    const newStudent = {
      id: newId,
      id_pendaftaran: `reg-${Date.now()}`,
      id_periode: data.activePeriod?.id || 'prd-2026-b1',
      id_peserta: null,
      nim: regForm.nim.trim(),
      name: regForm.name.trim(),
      email: regForm.email.trim(),
      phone: regForm.phone.trim(),
      dosenPa: regForm.dosenPa.trim() || '-',
      role: 'mahasiswa',
      isActive: true,
      password: regForm.password || 'password123',
      regNumber: `OCEP/2026/B1/${suffix}`,
      registeredAt: today,
      statusPengajuan: submitStatus,
      sumberPendaftaran: 'mandiri',
      statusVerifAdmin: 'menunggu',
      verificationStatus: 'Menunggu Verifikasi',
      catatanVerifAdmin: '',
      statusSeleksiProdi: 'menunggu',
      selectionStatus: 'Menunggu',
      catatanSeleksiProdi: '',
      statusKelulusan: 'aktif',
      completionStatus: 'Aktif',
      classId: '',
      groupId: '',
      documents: {
        ktm: ktmMeta,
        jadwal: jadwalMeta,
        komitmen: { ...komitmenMeta, statement: regForm.komitmenStatement },
      },
    };
    updateData((prev) => ({
      ...prev,
      users: [...prev.users, newStudent],
    }));
    setCurrentUserId(newId);
    setActiveTab('mhs-pendaftaran');
    setMode('dashboard');
    showToast(
      submitStatus === 'draft'
        ? 'Akun dibuat & pendaftaran disimpan sebagai Draft.'
        : 'Pendaftaran berhasil dikirim dan masuk ke antrean verifikasi Koordinator!'
    );
  };

  const handleSaveStudentProfileAndRegistration = async (statusPengajuanTarget) => {
    if (!currentUser) return;
    if (!profileForm.nim.trim() || !profileForm.name.trim() || !profileForm.email.trim()) {
      showToast('NIM, Nama Lengkap, dan Email Kampus tidak boleh kosong.', 'error');
      return;
    }

    const isSubmitting = statusPengajuanTarget === 'diajukan';
    const wasRevisi = currentUser.statusVerifAdmin === 'revisi';
    const nextVerifCode =
      isSubmitting && wasRevisi ? 'menunggu' : currentUser.statusVerifAdmin || 'menunggu';
    const nextVerifLabel =
      nextVerifCode === 'valid'
        ? 'Terverifikasi'
        : nextVerifCode === 'revisi'
        ? 'Perlu Revisi'
        : nextVerifCode === 'ditolak'
        ? 'Ditolak'
        : 'Menunggu Verifikasi';

    updateData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              id_periode: selectedPeriodId,
              nim: profileForm.nim.trim(),
              name: profileForm.name.trim(),
              email: profileForm.email.trim(),
              phone: profileForm.phone.trim(),
              dosenPa: profileForm.dosenPa.trim(),
              statusPengajuan: statusPengajuanTarget || u.statusPengajuan || 'diajukan',
              statusVerifAdmin: nextVerifCode,
              verificationStatus: nextVerifLabel,
              documents: {
                ...u.documents,
                komitmen: {
                  ...(u.documents?.komitmen || {
                    name: `Surat_Komitmen_${profileForm.nim.trim()}.pdf`,
                    uploadedAt: new Date().toISOString().slice(0, 10),
                    size: '450 KB',
                  }),
                  statement: mhsCommitmentInput,
                },
              },
            }
          : u
      ),
    }));

    clearProfileDraft();
    await apiUpdateProfile({
      nim: profileForm.nim.trim(),
      name: profileForm.name.trim(),
      email: profileForm.email.trim(),
      phone: profileForm.phone.trim(),
      dosenPa: profileForm.dosenPa.trim(),
    });
    if (statusPengajuanTarget) {
      const res = await apiSubmitRegistration(statusPengajuanTarget, mhsCommitmentInput, {
        periodId: selectedPeriodId,
        nim: profileForm.nim.trim(),
        dosenPa: profileForm.dosenPa.trim(),
      });
      if (res.ok && res.data) setData(res.data);
    }

    if (statusPengajuanTarget === 'draft') {
      showToast('Formulir pendaftaran berhasil disimpan sebagai Draft.');
    } else if (wasRevisi && isSubmitting) {
      showToast('Perbaikan berkas berhasil diajukan ulang! Status kembali ke Menunggu Verifikasi Koordinator.');
    } else if (isSubmitting) {
      showToast('Pendaftaran berhasil dikirim ke antrean Verifikasi Koordinator!');
    } else {
      showToast('Data profil mahasiswa berhasil diperbarui!');
    }
  };

  const handleStudentUploadDoc = async (docType, file) => {
    if (!file || !currentUser) return;
    const uploaded = await uploadFileToServer(file, docType);
    if (!uploaded) return;
    const docPayload =
      docType === 'komitmen'
        ? { ...uploaded, statement: mhsCommitmentInput }
        : uploaded;

    updateData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              documents: {
                ...u.documents,
                [docType]: docPayload,
              },
            }
          : u
      ),
    }));

    const res = await apiUpdateDocument(docType, docPayload, selectedPeriodId);
    if (res.ok && res.data) setData(res.data);
    showToast(`Berkas ${docType.toUpperCase()} (${uploaded.name}) berhasil diunggah!`);
  };

  // ============================================================================
  // KOORDINATOR ACTIONS
  // ============================================================================
  const handleCreatePeriod = async (e) => {
    e.preventDefault();
    if (!newPeriodForm.name.trim()) {
      showToast('Nama periode wajib diisi.', 'error');
      return;
    }

    if (editingPeriodId) {
      updateData((prev) => ({
        ...prev,
        periods: (prev.periods || []).map((p) =>
          p.id === editingPeriodId
            ? {
                ...p,
                name: newPeriodForm.name.trim(),
                openRegDate: newPeriodForm.openRegDate,
                closeRegDate: newPeriodForm.closeRegDate,
                startDate: newPeriodForm.startDate,
                endDate: newPeriodForm.endDate,
                status: newPeriodForm.status,
              }
            : p
        ),
      }));
      const res = await apiUpdatePeriod(editingPeriodId, {
        ...newPeriodForm,
        name: newPeriodForm.name.trim(),
      });
      if (res.ok && res.data) setData(res.data);
      setEditingPeriodId(null);
      showToast(`Periode "${newPeriodForm.name.trim()}" berhasil diperbarui!`);
    } else {
      const newPeriod = {
        id: `prd-${Date.now()}`,
        name: newPeriodForm.name.trim(),
        openRegDate: newPeriodForm.openRegDate,
        closeRegDate: newPeriodForm.closeRegDate,
        startDate: newPeriodForm.startDate,
        endDate: newPeriodForm.endDate,
        status: newPeriodForm.status,
        createdBy: currentUser?.id || 'u-koord-1',
      };
      updateData((prev) => ({
        ...prev,
        periods: [newPeriod, ...(prev.periods || [])],
        activePeriod:
          newPeriod.status === 'berjalan' || newPeriod.status === 'pendaftaran'
            ? newPeriod
            : prev.activePeriod,
      }));
      const res = await apiCreatePeriod(newPeriodForm);
      if (res.ok && res.data) setData(res.data);
      showToast(`Periode "${newPeriod.name}" berhasil ditambahkan!`);
    }

    setNewPeriodForm({
      name: '',
      openRegDate: '2026-10-01',
      closeRegDate: '2026-10-31',
      startDate: '2026-11-01',
      endDate: '2026-12-20',
      status: 'pendaftaran',
    });
  };

  const handleDeletePeriod = (prd) => {
    setConfirmModal({
      title: `Hapus Periode "${prd.name}"?`,
      message:
        'Periode hanya dapat dihapus jika belum memiliki data pendaftaran atau kelas terkait.',
      confirmLabel: 'Hapus Periode',
      variant: 'danger',
      onConfirm: async () => {
        const hasClass = (data.classes || []).some((c) => c.periodId === prd.id);
        const hasReg =
          students.some((s) => s.id_periode === prd.id) ||
          (data.registrations || []).some((r) => r.periodId === prd.id);
        if (hasClass || hasReg) {
          showToast(
            'Periode tidak dapat dihapus karena masih memiliki data pendaftaran/kelas. Ubah statusnya menjadi Ditutup atau Selesai.',
            'error'
          );
          return;
        }
        updateData((prev) => ({
          ...prev,
          periods: (prev.periods || []).filter((p) => p.id !== prd.id),
        }));
        const res = await apiDeletePeriod(prd.id);
        if (res.ok && res.data) setData(res.data);
        else if (res.status && !res.ok) {
          showToast(res.error || 'Gagal menghapus periode.', 'error');
          return;
        }
        showToast(`Periode "${prd.name}" berhasil dihapus.`);
      },
    });
  };

  const handleToggleTemplateActive = async (tpl) => {
    const nextActive = tpl.isActive === false ? true : false;
    updateData((prev) => ({
      ...prev,
      templates: (prev.templates || []).map((t) =>
        t.id === tpl.id ? { ...t, isActive: nextActive } : t
      ),
    }));
    const res = await apiToggleTemplate(tpl.id, nextActive);
    if (res.ok && res.data) setData(res.data);
    showToast(`Template "${tpl.title}" diubah menjadi ${nextActive ? 'Aktif' : 'Nonaktif'}.`);
  };

  const handleDeleteTemplate = (tpl) => {
    setConfirmModal({
      title: `Hapus Template "${tpl.title}"?`,
      message: 'Dokumen template ini tidak lagi tersedia di daftar unduhan mahasiswa.',
      confirmLabel: 'Hapus Template',
      variant: 'danger',
      onConfirm: async () => {
        updateData((prev) => ({
          ...prev,
          templates: (prev.templates || []).filter((t) => t.id !== tpl.id),
        }));
        const res = await apiDeleteTemplate(tpl.id);
        if (res.ok && res.data) setData(res.data);
        showToast(`Template "${tpl.title}" berhasil dihapus.`);
      },
    });
  };

  const handleChangePeriodStatus = async (periodId, status) => {
    updateData((prev) => {
      const updatedPeriods = (prev.periods || []).map((p) =>
        p.id === periodId ? { ...p, status } : p
      );
      const target = updatedPeriods.find((p) => p.id === periodId);
      return {
        ...prev,
        periods: updatedPeriods,
        activePeriod:
          status === 'berjalan' || status === 'pendaftaran'
            ? target || prev.activePeriod
            : prev.activePeriod,
      };
    });
    const res = await apiUpdatePeriodStatus(periodId, status);
    if (res.ok && res.data) setData(res.data);
    showToast(`Status periode berhasil diubah menjadi "${status.toUpperCase()}".`);
  };

  const handleCreateTemplate = async (e) => {
    e.preventDefault();
    if (!newTemplateForm.title.trim()) {
      showToast('Judul dokumen template wajib diisi.', 'error');
      return;
    }
    let fileMeta = {
      name: `${newTemplateForm.title.trim().replace(/\s+/g, '_')}.docx`,
      uploadedAt: new Date().toISOString().slice(0, 10),
    };
    if (newTemplateForm.file) {
      const uploaded = await uploadFileToServer(newTemplateForm.file, 'template');
      if (uploaded) fileMeta = uploaded;
    }
    const newTpl = {
      id: `tpl-${Date.now()}`,
      title: newTemplateForm.title.trim(),
      category: newTemplateForm.category,
      version: newTemplateForm.version || 'v1.0',
      fileName: fileMeta.name,
      fileUrl: fileMeta.url || '',
      uploadedBy: currentUser?.name || 'Koordinator OCEP',
      uploadedAt: fileMeta.uploadedAt,
      description: newTemplateForm.description.trim(),
    };
    updateData((prev) => ({
      ...prev,
      templates: [newTpl, ...(prev.templates || [])],
    }));
    const res = await apiCreateTemplate({
      title: newTpl.title,
      category: newTpl.category,
      version: newTpl.version,
      fileName: newTpl.fileName,
      description: newTpl.description,
    });
    if (res.ok && res.data) setData(res.data);
    setNewTemplateForm({
      title: '',
      category: 'Template Komitmen',
      version: 'v1.0',
      description: '',
      file: null,
    });
    showToast(`Template dokumen "${newTpl.title}" berhasil diunggah!`);
  };

  const handleVerifyStudentAction = async (userId, statusCode, noteText = '') => {
    const target = data.users.find((u) => u.id === userId);
    if (!target) return;
    if (target.statusPengajuan === 'draft') {
      showToast('Pendaftaran masih berstatus Draft dan belum diajukan oleh mahasiswa.', 'error');
      return;
    }
    if ((statusCode === 'revisi' || statusCode === 'ditolak') && !noteText.trim()) {
      showToast('Harap isi Catatan Verifikasi sebagai alasan Revisi atau Penolakan.', 'error');
      return;
    }

    const labelMap = {
      valid: 'Terverifikasi',
      revisi: 'Perlu Revisi',
      ditolak: 'Ditolak',
      menunggu: 'Menunggu Verifikasi',
    };

    updateData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              statusVerifAdmin: statusCode,
              verificationStatus: labelMap[statusCode] || 'Menunggu Verifikasi',
              catatanVerifAdmin: noteText.trim(),
              tglVerifAdmin: new Date().toISOString().slice(0, 19).replace('T', ' '),
            }
          : u
      ),
    }));

    const res = await apiVerifyStudent(userId, statusCode, noteText.trim());
    if (res.ok && res.data) setData(res.data);
    setVerifyModalStudentId(null);
    showToast(
      `Status verifikasi berkas "${target.name}" ditetapkan menjadi ${labelMap[statusCode]?.toUpperCase()}!`
    );
  };

  const handleSaveClass = async (e) => {
    e.preventDefault();
    if (!newClassForm.name.trim()) {
      showToast('Nama kelas wajib diisi.', 'error');
      return;
    }
    const mentorObj = mentors.find((m) => m.id === newClassForm.mentorId);
    const mentorDisplay = mentorObj ? mentorObj.name : 'Mentor OCEP';

    if (editingClassId) {
      const enrolledCount = students.filter((s) => s.classId === editingClassId).length;
      if (Number(newClassForm.quota) < enrolledCount) {
        showToast(
          `Kuota kelas (${newClassForm.quota}) tidak boleh lebih kecil dari jumlah peserta terdaftar (${enrolledCount}).`,
          'error'
        );
        return;
      }
      updateData((prev) => ({
        ...prev,
        classes: prev.classes.map((c) =>
          c.id === editingClassId
            ? {
                ...c,
                periodId: newClassForm.periodId,
                name: newClassForm.name.trim(),
                day: newClassForm.day,
                time: newClassForm.time,
                schedule: `${newClassForm.day}, ${newClassForm.time}`,
                mentorId: newClassForm.mentorId,
                mentor: mentorDisplay,
                quota: Number(newClassForm.quota) || 25,
                zoomLink: newClassForm.zoomLink.trim(),
                level: newClassForm.level.trim(),
              }
            : c
        ),
      }));
      const res = await apiUpdateClass(editingClassId, {
        periodId: newClassForm.periodId,
        name: newClassForm.name.trim(),
        day: newClassForm.day,
        time: newClassForm.time,
        mentorId: newClassForm.mentorId,
        quota: Number(newClassForm.quota) || 25,
        zoomLink: newClassForm.zoomLink.trim(),
        level: newClassForm.level.trim() || 'Intermediate Conversational',
      });
      if (res.ok && res.data) setData(res.data);
      setEditingClassId(null);
      showToast(`Data kelas "${newClassForm.name}" berhasil diperbarui!`);
    } else {
      const newCls = {
        id: `cls-${Date.now()}`,
        periodId: newClassForm.periodId,
        name: newClassForm.name.trim(),
        day: newClassForm.day,
        time: newClassForm.time,
        schedule: `${newClassForm.day}, ${newClassForm.time}`,
        mentorId: newClassForm.mentorId,
        mentor: mentorDisplay,
        quota: Number(newClassForm.quota) || 25,
        zoomLink: newClassForm.zoomLink.trim(),
        level: newClassForm.level.trim() || 'Intermediate Conversational',
      };
      updateData((prev) => ({
        ...prev,
        classes: [...prev.classes, newCls],
      }));
      const res = await apiCreateClass({
        periodId: newCls.periodId,
        name: newCls.name,
        day: newCls.day,
        time: newCls.time,
        schedule: newCls.schedule,
        mentorId: newCls.mentorId,
        mentor: newCls.mentor,
        quota: newCls.quota,
        zoomLink: newCls.zoomLink,
        level: newCls.level,
      });
      if (res.ok && res.data) setData(res.data);
      showToast(`Kelas baru "${newCls.name}" berhasil dibuat!`);
    }

    setNewClassForm({
      periodId: data.activePeriod?.id || 'prd-2026-b1',
      name: '',
      day: 'Sabtu',
      time: '09:00 - 11:00 WIB',
      mentorId: mentors[0]?.id || 'u-mentor-1',
      quota: 25,
      zoomLink: 'https://zoom.us/j/98234112098',
      level: 'Intermediate Conversational',
    });
  };

  const handleDeleteClass = (cls) => {
    setConfirmModal({
      title: `Hapus Kelas "${cls.name}"?`,
      message:
        'Peserta yang berada di kelas ini akan dilepas dari penempatan kelas dan siap diplot ulang.',
      confirmLabel: 'Hapus Kelas',
      variant: 'danger',
      onConfirm: async () => {
        updateData((prev) => ({
          ...prev,
          classes: prev.classes.filter((c) => c.id !== cls.id),
          users: prev.users.map((u) =>
            u.classId === cls.id ? { ...u, classId: '', groupId: '' } : u
          ),
        }));
        const res = await apiDeleteClass(cls.id);
        if (res.ok && res.data) setData(res.data);
        showToast(`Kelas "${cls.name}" berhasil dihapus.`);
      },
    });
  };

  const handlePlotStudentToClass = async (studentId, targetClassId) => {
    const student = data.users.find((u) => u.id === studentId);
    if (!student) return;

    if (targetClassId) {
      if (student.statusVerifAdmin !== 'valid') {
        showToast('Hanya mahasiswa dengan berkas VALID yang dapat diplot ke kelas.', 'error');
        return;
      }
      if (student.statusSeleksiProdi !== 'lolos') {
        showToast('Hanya mahasiswa yang LOLOS Seleksi Kaprodi yang dapat diplot ke kelas.', 'error');
        return;
      }
      const cls = data.classes.find((c) => c.id === targetClassId);
      if (cls) {
        const currentCount = students.filter(
          (s) => s.classId === targetClassId && s.id !== studentId
        ).length;
        if (currentCount >= Number(cls.quota || 25)) {
          showToast(`Kuota kelas "${cls.name}" sudah penuh (${cls.quota} peserta)!`, 'error');
          return;
        }
      }
    }

    updateData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === studentId
          ? {
              ...u,
              classId: targetClassId,
              groupId: targetClassId === u.classId ? u.groupId : '',
            }
          : u
      ),
    }));

    const res = await apiAssignClass(studentId, targetClassId);
    if (res.ok && res.data) setData(res.data);

    const clsName = data.classes.find((c) => c.id === targetClassId)?.name;
    showToast(
      targetClassId
        ? `${student.name} berhasil ditempatkan ke ${clsName}!`
        : `${student.name} dilepas dari penempatan kelas.`
    );
  };

  const handleUploadMaterial = async (e) => {
    e.preventDefault();
    if (!newMaterialForm.title.trim()) {
      showToast('Judul materi pembelajaran wajib diisi.', 'error');
      return;
    }
    let fileMeta = {
      name: `${newMaterialForm.title.trim().replace(/\s+/g, '_')}.pdf`,
      uploadedAt: new Date().toISOString().slice(0, 10),
    };
    if (newMaterialForm.file) {
      const uploaded = await uploadFileToServer(newMaterialForm.file, 'materi');
      if (uploaded) fileMeta = uploaded;
    }
    const ext = (fileMeta.name.split('.').pop() || 'PDF').toUpperCase();
    const newMat = {
      id: `mat-${Date.now()}`,
      title: newMaterialForm.title.trim(),
      category: newMaterialForm.category,
      classId: newMaterialForm.classId,
      uploadedBy: currentUser?.name || 'Koordinator OCEP',
      uploadedAt: fileMeta.uploadedAt,
      fileType: ext,
      fileName: fileMeta.name,
      fileUrl: fileMeta.url || '',
      description: newMaterialForm.description.trim(),
    };
    updateData((prev) => ({
      ...prev,
      materials: [newMat, ...(prev.materials || [])],
    }));
    const res = await apiCreateMaterial({
      title: newMat.title,
      category: newMat.category,
      classId: newMat.classId,
      fileType: newMat.fileType,
      fileName: newMat.fileName,
      description: newMat.description,
    });
    if (res.ok && res.data) setData(res.data);
    setNewMaterialForm({
      title: '',
      category: 'English Conversation',
      classId: data.classes[0]?.id || 'cls-1',
      description: '',
      file: null,
    });
    showToast(`Materi "${newMat.title}" berhasil diunggah!`);
  };

  const handleDeleteMaterial = async (matId) => {
    updateData((prev) => ({
      ...prev,
      materials: (prev.materials || []).filter((m) => m.id !== matId),
    }));
    const res = await apiDeleteMaterial(matId);
    if (res.ok && res.data) setData(res.data);
    showToast('Materi pembelajaran berhasil dihapus.');
  };

  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    if (!newAnnouncementForm.title.trim() || !newAnnouncementForm.zoomLink.trim()) {
      showToast('Judul Pengumuman dan Link Zoom wajib diisi.', 'error');
      return;
    }
    const matchedClass = data.classes.find(
      (c) => c.name === newAnnouncementForm.targetClass || c.id === newAnnouncementForm.targetClass
    );
    const matchedPeriod = (data.periods || []).find(
      (p) => p.id === newAnnouncementForm.periodId
    );
    const newAnn = {
      id: `ann-${Date.now()}`,
      periodId: newAnnouncementForm.periodId === 'all' ? '' : newAnnouncementForm.periodId,
      periodName: matchedPeriod?.name || 'Semua Periode',
      classId: matchedClass?.id || '',
      title: newAnnouncementForm.title.trim(),
      date: newAnnouncementForm.date.trim() || 'Jadwal Menyusul',
      zoomLink: newAnnouncementForm.zoomLink.trim(),
      meetingId: newAnnouncementForm.meetingId.trim() || '-',
      passcode: newAnnouncementForm.passcode.trim() || '-',
      targetClass: matchedClass?.name || 'Semua Kelas',
      note: newAnnouncementForm.note.trim(),
      active: true,
    };
    updateData((prev) => ({
      ...prev,
      announcements: [newAnn, ...(prev.announcements || [])],
    }));
    const res = await apiCreateAnnouncement(newAnn);
    if (res.ok && res.data) setData(res.data);
    setNewAnnouncementForm({
      title: '',
      date: '',
      zoomLink: '',
      meetingId: '',
      passcode: '',
      periodId: 'all',
      targetClass: 'Semua Kelas',
      note: '',
    });
    showToast(`Pengumuman & Link Zoom "${newAnn.title}" berhasil dipublikasikan!`);
  };

  const handleDeleteAnnouncement = async (annId) => {
    updateData((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== annId),
    }));
    const res = await apiDeleteAnnouncement(annId);
    if (res.ok && res.data) setData(res.data);
    showToast('Pengumuman berhasil dihapus.');
  };

  const handleSetGraduationStatus = (record, statusCode) => {
    const labelMap = {
      lulus: 'Lulus',
      tidak_lulus: 'Tidak Lulus',
      aktif: 'Aktif',
    };
    const rowKey = record.rowKey || record.id;
    const targetUserId = record.userId || record.id;
    const targetPesertaId = record.pesertaId || record.id_peserta || '';
    const targetPeriodId = record.periodId || record.id_periode || data.activePeriod?.id;
    const noteText =
      kelulusanNotes[rowKey] !== undefined
        ? kelulusanNotes[rowKey]
        : record.catatanKelulusan || '';

    setConfirmModal({
      title: `Tetapkan Status Akhir: ${labelMap[statusCode]}?`,
      message: `Anda akan menetapkan status kelulusan akhir mahasiswa "${record.name}" (${record.nim}) menjadi ${labelMap[statusCode]?.toUpperCase()}.`,
      confirmLabel: `Tetapkan ${labelMap[statusCode]}`,
      variant: statusCode === 'tidak_lulus' ? 'danger' : 'primary',
      onConfirm: async () => {
        updateData((prev) => ({
          ...prev,
          users: prev.users.map((u) =>
            u.id === targetUserId &&
            (!targetPeriodId || u.id_periode === targetPeriodId)
              ? {
                  ...u,
                  statusKelulusan: statusCode,
                  completionStatus: labelMap[statusCode] || 'Aktif',
                  catatanKelulusan: noteText,
                }
              : u
          ),
          registrations: (prev.registrations || []).map((r) =>
            (targetPesertaId && r.pesertaId === targetPesertaId) ||
            (r.userId === targetUserId && r.periodId === targetPeriodId)
              ? {
                  ...r,
                  statusKelulusan: statusCode,
                  completionStatus: labelMap[statusCode] || 'Aktif',
                  catatanKelulusan: noteText,
                }
              : r
          ),
        }));
        const res = await apiSetCompletionStatus(targetUserId, statusCode, noteText, {
          pesertaId: targetPesertaId,
          periodId: targetPeriodId,
        });
        if (res.ok && res.data) setData(res.data);
        showToast(
          `Status kelulusan akhir "${record.name}" berhasil ditetapkan menjadi ${labelMap[statusCode]}!`
        );
      },
    });
  };

  const handleChangeUserRole = (targetUser, newRole) => {
    if (targetUser.role === newRole) return;
    setConfirmModal({
      title: `Ubah Role Pengguna "${targetUser.name}"?`,
      message: `Role akan diubah dari "${targetUser.role.toUpperCase()}" menjadi "${newRole.toUpperCase()}" dan dicatat secara permanen pada tabel log_perubahan_role.`,
      confirmLabel: 'Ubah Role',
      onConfirm: async () => {
        const logEntry = {
          id: Date.now(),
          targetUserId: targetUser.id,
          targetName: targetUser.name,
          targetEmail: targetUser.email,
          oldRole: targetUser.role,
          newRole,
          changedBy: currentUser?.name || 'Koordinator OCEP',
          changedAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
        };
        updateData((prev) => ({
          ...prev,
          users: prev.users.map((u) =>
            u.id === targetUser.id ? { ...u, role: newRole } : u
          ),
          roleLogs: [logEntry, ...(prev.roleLogs || [])],
        }));
        const res = await apiChangeUserRole(targetUser.id, newRole);
        if (res.ok && res.data) setData(res.data);
        showToast(
          `Role "${targetUser.name}" berhasil diubah dari ${targetUser.role} ke ${newRole}!`
        );
      },
    });
  };

  const handleToggleUserActive = async (targetUser) => {
    if (targetUser.id === currentUser?.id) {
      showToast('Tidak dapat menonaktifkan akun Koordinator yang sedang aktif.', 'error');
      return;
    }
    const nextActive = targetUser.isActive === false ? true : false;
    updateData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === targetUser.id ? { ...u, isActive: nextActive } : u
      ),
    }));
    const res = await apiToggleUserActive(targetUser.id, nextActive);
    if (res.ok && res.data) setData(res.data);
    showToast(
      `Status akun "${targetUser.name}" diubah menjadi ${nextActive ? 'AKTIF' : 'NONAKTIF'}.`
    );
  };

  const handleCreateUserByKoordinator = async (e) => {
    e.preventDefault();
    if (!newUserForm.nim.trim() || !newUserForm.name.trim() || !newUserForm.email.trim()) {
      showToast('ID/NIM, Nama Lengkap, dan Email wajib diisi.', 'error');
      return;
    }
    const newId = `u-${newUserForm.role}-${Date.now()}`;
    const suffix = newUserForm.nim.trim().slice(-4).padStart(4, '0');
    const createdUser = {
      id: newId,
      id_pendaftaran: newUserForm.role === 'mahasiswa' ? `reg-${Date.now()}` : null,
      id_periode: data.activePeriod?.id || 'prd-2026-b1',
      nim: newUserForm.nim.trim(),
      name: newUserForm.name.trim(),
      email: newUserForm.email.trim(),
      phone: newUserForm.phone.trim(),
      dosenPa: '-',
      role: newUserForm.role,
      isActive: true,
      password: newUserForm.password || 'password123',
      regNumber: newUserForm.role === 'mahasiswa' ? `OCEP/2026/B1/${suffix}` : '',
      registeredAt: new Date().toISOString().slice(0, 10),
      statusPengajuan: 'diajukan',
      sumberPendaftaran: 'mandiri',
      statusVerifAdmin: 'valid',
      verificationStatus: 'Terverifikasi',
      statusSeleksiProdi: 'menunggu',
      selectionStatus: 'Menunggu',
      statusKelulusan: 'aktif',
      completionStatus: 'Aktif',
      classId: '',
      groupId: '',
      documents: {},
    };
    updateData((prev) => ({
      ...prev,
      users: [...prev.users, createdUser],
    }));
    const res = await apiCreateUser(newUserForm);
    if (res.ok && res.data) setData(res.data);
    setNewUserForm({
      nim: '',
      name: '',
      email: '',
      phone: '',
      role: 'mahasiswa',
      password: 'password123',
    });
    showToast(`Akun pengguna "${createdUser.name}" (${createdUser.role}) berhasil ditambahkan!`);
  };

  // ============================================================================
  // KAPRODI ACTIONS
  // ============================================================================
  const handleSetSelectionByKaprodi = async (studentId, statusCode, noteText = '') => {
    const student = data.users.find((u) => u.id === studentId);
    if (!student) return;
    if (student.statusVerifAdmin !== 'valid') {
      showToast(
        'Kaprodi hanya dapat menyeleksi pendaftar yang berkas administrasinya sudah VALID.',
        'error'
      );
      return;
    }
    const labelMap = {
      lolos: 'Lolos',
      tidak_lolos: 'Tidak Lolos',
      menunggu: 'Menunggu',
    };
    updateData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === studentId
          ? {
              ...u,
              statusSeleksiProdi: statusCode,
              selectionStatus: labelMap[statusCode] || 'Menunggu',
              catatanSeleksiProdi: noteText.trim(),
              tglSeleksiProdi: new Date().toISOString().slice(0, 19).replace('T', ' '),
            }
          : u
      ),
    }));
    const res = await apiSetSelectionStatus(studentId, statusCode, noteText.trim());
    if (res.ok && res.data) setData(res.data);
    setSeleksiModalStudentId(null);
    showToast(
      `Keputusan Seleksi Akademik "${student.name}" ditetapkan menjadi ${labelMap[statusCode]?.toUpperCase()}!`
    );
  };

  const handleAddCandidateByKaprodi = async (e) => {
    e.preventDefault();
    if (
      !kpdCandidateForm.nim.trim() ||
      !kpdCandidateForm.name.trim() ||
      !kpdCandidateForm.email.trim()
    ) {
      showToast('NIM, Nama Lengkap, dan Email Kampus wajib diisi.', 'error');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const suffix = kpdCandidateForm.nim.trim().slice(-4).padStart(4, '0');
    const seleksiCode =
      kpdCandidateForm.selectionStatus === 'Lolos' ? 'lolos' : 'menunggu';
    const newCandidate = {
      id: `u-mhs-${Date.now()}`,
      id_pendaftaran: `reg-${Date.now()}`,
      id_periode: data.activePeriod?.id || 'prd-2026-b1',
      id_peserta: null,
      nim: kpdCandidateForm.nim.trim(),
      name: kpdCandidateForm.name.trim(),
      email: kpdCandidateForm.email.trim(),
      phone: kpdCandidateForm.phone.trim(),
      dosenPa: kpdCandidateForm.dosenPa.trim() || '-',
      role: 'mahasiswa',
      isActive: true,
      password: 'password123',
      regNumber: `OCEP/2026/B1/${suffix}`,
      registeredAt: today,
      statusPengajuan: 'diajukan',
      sumberPendaftaran: 'diinput_kaprodi',
      statusVerifAdmin: 'menunggu',
      verificationStatus: 'Menunggu Verifikasi',
      catatanVerifAdmin: 'Rekomendasi Program Studi (Menunggu verifikasi berkas oleh Koordinator)',
      statusSeleksiProdi: seleksiCode,
      selectionStatus: kpdCandidateForm.selectionStatus,
      catatanSeleksiProdi: kpdCandidateForm.note.trim(),
      statusKelulusan: 'aktif',
      completionStatus: 'Aktif',
      classId: '',
      groupId: '',
      documents: {
        ktm: { name: `KTM_${kpdCandidateForm.nim.trim()}.pdf`, uploadedAt: today, size: '350 KB' },
        jadwal: { name: `Jadwal_${kpdCandidateForm.nim.trim()}.pdf`, uploadedAt: today, size: '280 KB' },
        komitmen: {
          name: `Komitmen_${kpdCandidateForm.nim.trim()}.pdf`,
          uploadedAt: today,
          size: '410 KB',
          statement: 'Direkomendasikan langsung oleh Ketua Program Studi untuk mengikuti OCEP.',
        },
      },
    };

    updateData((prev) => ({
      ...prev,
      users: [...prev.users, newCandidate],
    }));

    const res = await apiAddCandidate(kpdCandidateForm);
    if (res.ok && res.data) setData(res.data);

    setKpdCandidateForm({
      nim: '',
      name: '',
      email: '',
      phone: '',
      dosenPa: '',
      selectionStatus: 'Lolos',
      note: 'Mahasiswa rekomendasi unggulan Program Studi.',
    });
    setActiveTab('kpd-pendaftar');
    showToast(
      `Calon mahasiswa rekomendasi prodi "${newCandidate.name}" berhasil ditambahkan (sumber_pendaftaran = 'diinput_kaprodi')!`
    );
  };

  // ============================================================================
  // MENTOR ACTIONS
  // ============================================================================
  const handleCreateGroupByMentor = async (e) => {
    e.preventDefault();
    if (!newGroupForm.name.trim()) {
      showToast('Nama kelompok diskusi wajib diisi.', 'error');
      return;
    }
    const newGrp = {
      id: `grp-${Date.now()}`,
      name: newGroupForm.name.trim(),
      classId: newGroupForm.classId,
      quota: Number(newGroupForm.quota) || 10,
      waLink: newGroupForm.waLink.trim(),
      topic: newGroupForm.topic.trim() || 'Cross-Cultural Speaking & Discussion',
      facilitator: newGroupForm.facilitator.trim() || currentUser?.name || 'Mentor OCEP',
    };
    updateData((prev) => ({
      ...prev,
      groups: [...(prev.groups || []), newGrp],
    }));
    const res = await apiCreateGroup(newGrp);
    if (res.ok && res.data) setData(res.data);
    setNewGroupForm({
      name: '',
      classId: newGroupForm.classId,
      quota: 10,
      waLink: 'https://chat.whatsapp.com/',
      topic: '',
      facilitator: '',
    });
    showToast(`Kelompok diskusi "${newGrp.name}" berhasil dibuat!`);
  };

  const handleAssignStudentToGroup = async (studentId, groupId) => {
    const student = data.users.find((u) => u.id === studentId);
    if (!student) return;
    if (groupId) {
      const grp = data.groups.find((g) => g.id === groupId);
      if (grp) {
        if (student.classId !== grp.classId) {
          showToast('Kelompok diskusi harus berasal dari kelas yang sama dengan mahasiswa.', 'error');
          return;
        }
        const count = students.filter(
          (s) => s.groupId === groupId && s.id !== studentId
        ).length;
        if (count >= Number(grp.quota || 10)) {
          showToast(`Kuota kelompok "${grp.name}" sudah penuh (${grp.quota} anggota)!`, 'error');
          return;
        }
      }
    }
    updateData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === studentId ? { ...u, groupId } : u
      ),
    }));
    const res = await apiAssignGroup(studentId, groupId);
    if (res.ok && res.data) setData(res.data);
    showToast(`Penempatan kelompok diskusi "${student.name}" berhasil diperbarui!`);
  };

  const handleCreateSessionByMentor = async (e) => {
    e.preventDefault();
    if (!newSessionForm.title.trim()) {
      showToast('Topik / Judul Pertemuan wajib diisi.', 'error');
      return;
    }
    const cls = data.classes.find((c) => c.id === newSessionForm.classId);
    const num = Number(newSessionForm.sessionNumber) || 1;
    const sessionLabel = `Pertemuan ${num}`;
    const newSess = {
      id: `prt-${newSessionForm.classId}-${num}-${Date.now()}`,
      classId: newSessionForm.classId,
      className: cls?.name || '',
      sessionNumber: num,
      sessionLabel,
      title: newSessionForm.title.trim(),
      zoomLink: newSessionForm.zoomLink.trim(),
      date: newSessionForm.date,
    };
    updateData((prev) => ({
      ...prev,
      sessions: [...(prev.sessions || []), newSess],
    }));
    const res = await apiCreateSession(newSess);
    if (res.ok && res.data) setData(res.data);
    setAttendanceSession(sessionLabel);
    setAttendanceDate(newSessionForm.date);
    setNewSessionForm((prev) => ({
      ...prev,
      sessionNumber: num + 1,
      title: '',
    }));
    showToast(`${sessionLabel} (${newSess.title}) berhasil ditambahkan!`);
  };

  const handleMarkAttendance = async (student, statusLabel) => {
    const note =
      attendanceNotes[student.id] !== undefined
        ? attendanceNotes[student.id]
        : data.attendance.find(
            (a) => a.studentId === student.id && a.session === attendanceSession
          )?.note || '';

    updateData((prev) => {
      const existingIdx = prev.attendance.findIndex(
        (a) => a.studentId === student.id && a.session === attendanceSession
      );
      const record = {
        id: `abs-${student.id}-${attendanceSession}`,
        studentId: student.id,
        nim: student.nim,
        studentName: student.name,
        classId: student.classId,
        session: attendanceSession,
        date: attendanceDate,
        status: statusLabel,
        note,
      };
      const nextAtt =
        existingIdx >= 0
          ? prev.attendance.map((item, i) => (i === existingIdx ? record : item))
          : [...prev.attendance, record];
      return { ...prev, attendance: nextAtt };
    });

    const res = await apiMarkAttendance(
      student.id,
      attendanceSession,
      attendanceDate,
      statusLabel,
      note
    );
    if (res.ok && res.data) setData(res.data);
    showToast(`Presensi ${student.name} (${attendanceSession}): ${statusLabel}`);
  };

  const handleDeleteGroupByMentor = (grp) => {
    setConfirmModal({
      title: `Hapus Kelompok "${grp.name}"?`,
      message: 'Anggota kelompok ini akan dilepas dari kelompok dan tetap berada di kelasnya.',
      confirmLabel: 'Hapus Kelompok',
      variant: 'danger',
      onConfirm: async () => {
        updateData((prev) => ({
          ...prev,
          groups: (prev.groups || []).filter((g) => g.id !== grp.id),
          users: prev.users.map((u) =>
            u.groupId === grp.id ? { ...u, groupId: '' } : u
          ),
        }));
        const res = await apiDeleteGroup(grp.id);
        if (res.ok && res.data) setData(res.data);
        showToast(`Kelompok "${grp.name}" berhasil dihapus.`);
      },
    });
  };

  const handleExportAttendanceXlsx = () => {
    const allowedClassIds =
      currentUser?.role === 'mentor'
        ? new Set(
            (data.classes.filter((c) => c.mentorId === currentUser.id).length > 0
              ? data.classes.filter((c) => c.mentorId === currentUser.id)
              : data.classes
            ).map((c) => c.id)
          )
        : null;

    const targetStudents = students.filter(
      (s) =>
        Boolean(s.classId) &&
        (!allowedClassIds || allowedClassIds.has(s.classId)) &&
        (mentorClassFilter === 'all' || s.classId === mentorClassFilter)
    );
    if (targetStudents.length === 0) {
      showToast('Tidak ada peserta di kelas yang dipilih untuk diekspor.', 'error');
      return;
    }

    const headers = [
      'NIM',
      'Nama Mahasiswa',
      'Kelas',
      'Kelompok Diskusi',
      'Pertemuan',
      'Tanggal',
      'Status Kehadiran',
      'Catatan Evaluasi',
    ];
    const rows = [headers];
    targetStudents.forEach((s) => {
      const cls = data.classes.find((c) => c.id === s.classId);
      const grp = data.groups.find((g) => g.id === s.groupId);
      const rec = data.attendance.find(
        (a) => a.studentId === s.id && a.session === attendanceSession
      );
      rows.push([
        s.nim || '',
        s.name || '',
        cls?.name || 'Belum Diplot',
        grp?.name || 'Belum Ada Kelompok',
        attendanceSession,
        rec?.date || attendanceDate,
        rec?.status || 'Hadir',
        attendanceNotes[s.id] !== undefined ? attendanceNotes[s.id] : rec?.note || '',
      ]);
    });

    const cleanSession = attendanceSession.replace(/\s+/g, '_');
    const fileName = `Rekap_Absensi_OCEP_${cleanSession}_${attendanceDate}.xlsx`;
    exportRowsToXlsx(rows, fileName, 'Rekap Absensi OCEP');
    showToast(`File Excel ${fileName} berhasil diunduh!`);
  };

  const handleImportAttendanceXlsx = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      showToast('Format file salah! Wajib mengunggah file Excel berformat .xlsx.', 'error');
      return;
    }
    try {
      const rows = await parseXlsxFileClient(file);
      if (!rows || rows.length < 2) {
        showToast('File Excel (.xlsx) kosong atau tidak memiliki baris data di bawah header.', 'error');
        return;
      }

      const header = rows[0].map((h) => String(h || '').toLowerCase().trim());
      const nimIdx = header.findIndex((h) => h.includes('nim'));
      const sessionIdx = header.findIndex((h) => h.includes('pertemuan') || h.includes('sesi'));
      const dateIdx = header.findIndex((h) => h.includes('tanggal') || h.includes('date'));
      const statusIdx = header.findIndex((h) => h.includes('status') || h.includes('kehadiran'));
      const noteIdx = header.findIndex((h) => h.includes('catatan') || h.includes('evaluasi'));

      if (nimIdx < 0 || statusIdx < 0) {
        showToast(
          'Struktur kolom file .xlsx tidak sesuai! Pastikan memiliki header "NIM" dan "Status Kehadiran".',
          'error'
        );
        return;
      }

      const assignedIds =
        currentUser?.role === 'mentor'
          ? new Set(
              (data.classes.filter((c) => c.mentorId === currentUser.id).length > 0
                ? data.classes.filter((c) => c.mentorId === currentUser.id)
                : data.classes
              ).map((c) => c.id)
            )
          : null;

      const validMap = { hadir: 'Hadir', izin: 'Izin', sakit: 'Sakit', alpa: 'Alpa' };
      const seenKeys = new Set();
      const validRecords = [];
      const rowErrors = [];

      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const rowNum = i + 1;
        const nimVal = String(r[nimIdx] || '').trim();
        if (!nimVal) continue;

        const sessVal =
          (sessionIdx >= 0 && String(r[sessionIdx] || '').trim()) || attendanceSession;
        const dupKey = `${nimVal.toLowerCase()}#${sessVal.toLowerCase()}`;
        if (seenKeys.has(dupKey)) {
          rowErrors.push(`Baris ${rowNum}: Duplikasi NIM ${nimVal} pada ${sessVal}.`);
          continue;
        }
        seenKeys.add(dupKey);

        const student = data.users.find(
          (u) => u.role === 'mahasiswa' && u.nim === nimVal
        );
        if (!student || !student.classId) {
          rowErrors.push(`Baris ${rowNum}: NIM ${nimVal} tidak terdaftar sebagai peserta kelas aktif.`);
          continue;
        }
        if (assignedIds && !assignedIds.has(student.classId)) {
          rowErrors.push(`Baris ${rowNum}: NIM ${nimVal} bukan peserta kelas yang Anda ampu.`);
          continue;
        }
        if (mentorClassFilter !== 'all' && student.classId !== mentorClassFilter) {
          rowErrors.push(`Baris ${rowNum}: NIM ${nimVal} tidak berada di kelas yang sedang difilter.`);
          continue;
        }

        const rawStatus = String(r[statusIdx] || '').trim().toLowerCase();
        const normalizedStatus = validMap[rawStatus];
        if (!normalizedStatus) {
          rowErrors.push(`Baris ${rowNum}: Status "${r[statusIdx]}" tidak valid (gunakan Hadir/Izin/Sakit/Alpa).`);
          continue;
        }

        const dateVal =
          (dateIdx >= 0 && String(r[dateIdx] || '').trim()) || attendanceDate;
        const noteVal = (noteIdx >= 0 && String(r[noteIdx] || '').trim()) || '';

        validRecords.push({
          student,
          sessVal,
          dateVal,
          normalizedStatus,
          noteVal,
        });
      }

      if (validRecords.length === 0) {
        showToast(
          rowErrors.length > 0
            ? `Import dibatalkan: ${rowErrors.slice(0, 2).join(' | ')}`
            : 'Tidak ditemukan baris presensi yang valid di dalam file .xlsx.',
          'error'
        );
        return;
      }

      const apiRowsPayload = validRecords.map((item) => ({
        nim: item.student.nim,
        session: item.sessVal,
        date: item.dateVal,
        status: item.normalizedStatus,
        note: item.noteVal,
      }));

      updateData((prev) => {
        const nextAtt = [...prev.attendance];
        validRecords.forEach(({ student, sessVal, dateVal, normalizedStatus, noteVal }) => {
          const record = {
            id: `abs-${student.id}-${sessVal}`,
            studentId: student.id,
            nim: student.nim,
            studentName: student.name,
            classId: student.classId,
            session: sessVal,
            date: dateVal,
            status: normalizedStatus,
            note: noteVal,
          };
          const existingIdx = nextAtt.findIndex(
            (a) => a.studentId === student.id && a.session === sessVal
          );
          if (existingIdx >= 0) nextAtt[existingIdx] = record;
          else nextAtt.push(record);
        });
        return { ...prev, attendance: nextAtt };
      });

      if (dbConnected) {
        const uploadRes = await apiUploadAttendanceXlsx(
          file,
          attendanceSession,
          attendanceDate,
          mentorClassFilter
        );
        if (uploadRes.ok && uploadRes.data) {
          setData(uploadRes.data);
        } else if (apiRowsPayload.length > 0) {
          const fallbackRes = await apiImportAttendance(
            apiRowsPayload,
            attendanceSession,
            attendanceDate,
            mentorClassFilter
          );
          if (fallbackRes.ok && fallbackRes.data) setData(fallbackRes.data);
        }
      }

      const warningSuffix =
        rowErrors.length > 0 ? ` (${rowErrors.length} baris tidak valid dilewati)` : '';
      showToast(
        `Berhasil mengimpor ${validRecords.length} baris presensi dari Excel (.xlsx)!${warningSuffix}`
      );
    } catch (err) {
      showToast(err.message || 'Gagal membaca file Excel (.xlsx).', 'error');
    }
  };

  // ============================================================================
  // LOGIN / REGISTER VIEWS (WHEN NOT IN DASHBOARD)
  // ============================================================================
  if (mode === 'login' || mode === 'register' || !currentUser) {
    return (
      <div className="min-h-screen bg-[#f5f8fc] text-slate-900 flex flex-col justify-between">
        {/* Toast Notification on Login/Register */}
        {toast && (
          <div className="fixed top-4 right-4 z-50 max-w-md animate-in fade-in slide-in-from-top-2 duration-200">
            <div
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
                toast.type === 'error'
                  ? 'bg-rose-900 text-white border-rose-700'
                  : 'bg-slate-900 text-white border-slate-700'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertTriangle size={16} className="text-rose-300 shrink-0" />
              ) : (
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
              )}
              <span>{toast.msg}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="ml-2 text-slate-400 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Top bar */}
        <header className="bg-white border-t-[3px] border-t-[#e91637] border-b border-blue-100 px-6 py-4 sticky top-0 z-30">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#0d3b6c] bg-blue-50 hover:bg-blue-100 transition"
                >
                  <ArrowLeft size={15} />
                  Kembali ke Beranda
                </button>
              )}
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#e91637] text-white flex items-center justify-center font-bold text-sm shadow-2xs">
                  OC
                </div>
                <div>
                  <div className="text-sm font-bold text-[#0d3b6c] tracking-tight">
                    PORTAL SIAKAD OCEP
                  </div>
                  <div className="text-xs text-slate-500">
                    Online Cultural Exchange Program · Universitas Budi Luhur
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                  dbConnected
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-blue-50 text-blue-800 border-blue-200'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    dbConnected ? 'bg-emerald-500' : 'bg-blue-500'
                  }`}
                />
                {dbConnected ? 'MySQL XAMPP: ocep_db Aktif' : 'Interactive Store Aktif'}
              </span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-6xl w-full mx-auto px-4 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Login or Register Form */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-blue-100 border-t-[3px] border-t-[#15569d] shadow-xs p-6 sm:p-8">
            <div className="flex items-center gap-2 p-1 bg-blue-50/80 rounded-xl mb-6 border border-blue-100">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                  mode !== 'register'
                    ? 'bg-[#0d3b6c] text-white shadow-2xs'
                    : 'text-[#0d3b6c] hover:bg-white/70'
                }`}
              >
                Masuk Akun (Login)
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                  mode === 'register'
                    ? 'bg-[#0d3b6c] text-white shadow-2xs'
                    : 'text-[#0d3b6c] hover:bg-white/70'
                }`}
              >
                Registrasi Mahasiswa Baru
              </button>
            </div>

            {mode !== 'register' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    Masuk ke Dashboard OCEP
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Gunakan akun terdaftar atau klik tombol Akses Cepat 4 Role di samping untuk presentasi/demo.
                  </p>
                </div>

                {loginError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                    {loginError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Kampus / NIM / Kode Identitas
                  </label>
                  <input
                    type="text"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="Contoh: koordinator@budiluhur.ac.id atau 2211500142"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Default demo: password123"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-[#e91637] hover:bg-[#cc102f] text-white text-sm font-semibold flex items-center justify-center gap-2 transition shadow-2xs"
                >
                  <LogIn size={16} />
                  Masuk ke Portal OCEP
                </button>
              </form>
            ) : (
              <form
                onSubmit={(e) => handleStandaloneRegister(e, 'diajukan')}
                className="space-y-4"
              >
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    Registrasi Mandiri Mahasiswa OCEP
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Periode Aktif: <strong className="text-slate-700">{data.activePeriod?.name}</strong>
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      NIM *
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.nim}
                      onChange={(e) => setRegForm({ ...regForm, nim: e.target.value })}
                      placeholder="2311500xxx"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Lengkap *
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.name}
                      onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                      placeholder="Nama sesuai KTM"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Kampus *
                    </label>
                    <input
                      type="email"
                      required
                      value={regForm.email}
                      onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                      placeholder="nim@student.budiluhur.ac.id"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      No. Telepon / WhatsApp *
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.phone}
                      onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                      placeholder="0812xxxxxxxx"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Dosen Penasihat Akademik (PA) *
                  </label>
                  <input
                    type="text"
                    required
                    value={regForm.dosenPa}
                    onChange={(e) => setRegForm({ ...regForm, dosenPa: e.target.value })}
                    placeholder="Contoh: Dr. Ir. Hendra Wijaya, M.Kom."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <label className="border border-dashed border-slate-300 rounded-xl p-2.5 text-xs cursor-pointer hover:bg-slate-50">
                    <span className="font-semibold text-slate-700 block mb-1">File KTM</span>
                    <span className="text-slate-500 truncate block">
                      {regForm.ktmFile ? regForm.ktmFile.name : 'Pilih PDF/JPG'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) =>
                        setRegForm({ ...regForm, ktmFile: e.target.files?.[0] || null })
                      }
                    />
                  </label>
                  <label className="border border-dashed border-slate-300 rounded-xl p-2.5 text-xs cursor-pointer hover:bg-slate-50">
                    <span className="font-semibold text-slate-700 block mb-1">Jadwal Kuliah</span>
                    <span className="text-slate-500 truncate block">
                      {regForm.jadwalFile ? regForm.jadwalFile.name : 'Pilih PDF/JPG'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) =>
                        setRegForm({ ...regForm, jadwalFile: e.target.files?.[0] || null })
                      }
                    />
                  </label>
                  <label className="border border-dashed border-slate-300 rounded-xl p-2.5 text-xs cursor-pointer hover:bg-slate-50">
                    <span className="font-semibold text-slate-700 block mb-1">Surat Komitmen</span>
                    <span className="text-slate-500 truncate block">
                      {regForm.komitmenFile ? regForm.komitmenFile.name : 'Pilih PDF/DOCX'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) =>
                        setRegForm({ ...regForm, komitmenFile: e.target.files?.[0] || null })
                      }
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={(e) => handleStandaloneRegister(e, 'draft')}
                    className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
                  >
                    Simpan sebagai Draft
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <Send size={14} />
                    Kirim Pendaftaran
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right Column: 1-Click Quick Role Switcher for Demo */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white rounded-2xl border border-blue-100 border-t-[3px] border-t-[#e91637] shadow-xs p-6">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="text-base font-bold text-[#0d3b6c]">
                  Quick Role Switcher (Akses Cepat 1-Klik)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#fff1f2] text-[#e91637] border border-[#fecdd3]">
                  4 Role Utama RBAC
                </span>
              </div>
              <p className="text-xs text-slate-600 mb-4">
                Klik salah satu kartu di bawah untuk langsung masuk ke dashboard peran tersebut dan menguji alur data lintas-role secara real-time:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => handleQuickRoleSwitch(acc.role, acc.userId)}
                    className="text-left p-4 rounded-xl border border-blue-100 hover:border-[#e91637] hover:bg-[#fff1f2]/40 transition group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0d3b6c] group-hover:text-[#e91637]">
                        {acc.label}
                      </span>
                      <LogIn size={14} className="text-blue-400 group-hover:text-[#e91637]" />
                    </div>
                    <div className="text-xs font-medium text-slate-800 mb-1 truncate">
                      {acc.email}
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">{acc.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </main>

        {/* Bottom Reset Demo Data Button */}
        <footer className="px-6 py-4 border-t border-slate-200 bg-white">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <span>Portal SIAKAD OCEP · Universitas Budi Luhur</span>
            <button
              type="button"
              onClick={handleResetDemoData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-600 font-semibold transition"
            >
              <RotateCcw size={13} />
              Reset Demo Data
            </button>
          </div>
        </footer>

        <ConfirmModal modal={confirmModal} onClose={() => setConfirmModal(null)} />
      </div>
    );
  }

  // ============================================================================
  // COMPUTED DATA FOR ACTIVE ROLE VIEWS
  // ============================================================================
  const navItems = NAV_ITEMS_BY_ROLE[currentUser.role] || [];
  const activeNavObj = navItems.find((n) => n.id === activeTab) || navItems[0];

  // Koordinator stats
  const submittedStudents = students.filter((s) => s.statusPengajuan !== 'draft');
  const pendingVerifCount = submittedStudents.filter(
    (s) => s.statusVerifAdmin === 'menunggu'
  ).length;
  const revisiVerifCount = submittedStudents.filter(
    (s) => s.statusVerifAdmin === 'revisi'
  ).length;
  const validVerifCount = submittedStudents.filter(
    (s) => s.statusVerifAdmin === 'valid'
  ).length;
  const totalQuotaAllClasses = data.classes.reduce(
    (acc, c) => acc + Number(c.quota || 0),
    0
  );
  const totalFilledAllClasses = students.filter((s) => Boolean(s.classId)).length;

  // Filtered students for Koordinator Verifikasi
  const filteredVerifStudents = submittedStudents.filter((s) => {
    if (verifFilter !== 'all' && s.statusVerifAdmin !== verifFilter) return false;
    if (verifSearch.trim()) {
      const q = verifSearch.toLowerCase();
      return (
        s.name?.toLowerCase().includes(q) ||
        s.nim?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Students eligible for Class Plotting (`valid` admin AND `lolos` Kaprodi)
  const plotEligibleStudents = students.filter(
    (s) => s.statusVerifAdmin === 'valid' && s.statusSeleksiProdi === 'lolos'
  );

  // Kaprodi eligible students (`valid` admin OR `diinput_kaprodi`)
  const kaprodiBaseStudents = students.filter(
    (s) => s.statusVerifAdmin === 'valid' || s.sumberPendaftaran === 'diinput_kaprodi'
  );
  const uniqueAngkatanList = Array.from(
    new Set(kaprodiBaseStudents.map((s) => (s.nim || '').slice(0, 2)).filter(Boolean))
  ).sort();
  const uniqueDosenList = Array.from(
    new Set(
      kaprodiBaseStudents
        .map((s) => s.dosenPa)
        .filter((d) => d && d !== '-')
    )
  );
  const filteredKaprodiStudents = kaprodiBaseStudents.filter((s) => {
    if (kpdPeriodFilter !== 'all' && s.id_periode !== kpdPeriodFilter) return false;
    if (kpdAngkatanFilter !== 'all' && !(s.nim || '').startsWith(kpdAngkatanFilter))
      return false;
    if (kpdDosenFilter !== 'all' && s.dosenPa !== kpdDosenFilter) return false;
    if (kpdStatusFilter !== 'all' && s.statusSeleksiProdi !== kpdStatusFilter)
      return false;
    return true;
  });

  // Mentor classes & students
  const mentorAssignedClasses =
    data.classes.filter((c) => c.mentorId === currentUser.id).length > 0
      ? data.classes.filter((c) => c.mentorId === currentUser.id)
      : data.classes;

  // ============================================================================
  // DASHBOARD SHELL (SIDEBAR + TOPBAR + MAIN CONTENT)
  // ============================================================================
  return (
    <div className="min-h-screen bg-[#f5f8fc] text-slate-900 flex flex-col lg:flex-row">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 max-w-md animate-in fade-in slide-in-from-top-2 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
              toast.type === 'error'
                ? 'bg-rose-900 text-white border-rose-700'
                : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle size={16} className="text-rose-300 shrink-0" />
            ) : (
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            )}
            <span>{toast.msg}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-2 text-slate-400 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Left Sidebar Navigation - Tema Biru Navy, Merah & Putih */}
      <aside className="w-full lg:w-68 bg-[#0d3b6c] text-white border-t-[3px] border-t-[#e91637] lg:border-t-0 lg:border-r border-[#0a2d54] shrink-0 flex flex-col justify-between shadow-md">
        <div>
          {/* Brand Header */}
          <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#e91637] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                OC
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">
                  SIAKAD OCEP
                </div>
                <div className="text-[11px] text-blue-200 truncate">
                  Universitas Budi Luhur
                </div>
              </div>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                title="Kembali ke Landing Page"
                className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition"
              >
                <ArrowLeft size={16} />
              </button>
            )}
          </div>

          {/* Active User Card */}
          <div className="p-4 border-b border-white/10 bg-[#0a2f57]/60">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#e91637] text-white">
                {ROLE_LABELS[currentUser.role] || currentUser.role}
              </span>
              <span className="text-[11px] font-mono text-blue-200">
                {currentUser.nim}
              </span>
            </div>
            <div className="text-sm font-bold text-white truncate">
              {currentUser.name}
            </div>
            <div className="text-xs text-blue-200/90 truncate">{currentUser.email}</div>

            {/* If role === mahasiswa, allow switching between sample student accounts to test Draft/Revisi/Valid */}
            {currentUser.role === 'mahasiswa' && (
              <div className="mt-3 pt-2.5 border-t border-white/15">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-blue-200 mb-1">
                  Simulasi Akun Mahasiswa:
                </label>
                <select
                  value={currentUser.id}
                  onChange={(e) => handleQuickRoleSwitch('mahasiswa', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-white/20 bg-white text-xs font-medium text-slate-800"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.statusPengajuan === 'draft' ? 'Draft' : s.statusVerifAdmin})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Navigation Menu */}
          <nav className="p-3 space-y-1 flex lg:flex-col overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                    isActive
                      ? 'bg-[#e91637] text-white shadow-sm'
                      : 'text-blue-100 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon size={16} className="shrink-0" />
                  <span>{item.label}</span>
                  {item.id === 'krd-verifikasi' && pendingVerifCount > 0 && (
                    <span
                      className={`ml-auto px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? 'bg-white text-[#e91637]'
                          : 'bg-[#e91637] text-white'
                      }`}
                    >
                      {pendingVerifCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Active Period & Logout */}
        <div className="hidden lg:block p-4 border-t border-white/10 space-y-2.5">
          <div className="p-3 rounded-xl bg-white/10 border border-white/15">
            <div className="flex items-center justify-between gap-1 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                Periode Aktif
              </span>
              <StatusBadge status={data.activePeriod?.status || 'berjalan'} />
            </div>
            <div className="text-xs font-bold text-white leading-snug">
              {data.activePeriod?.name}
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetDemoData}
            className="w-full py-2 px-3 rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 text-blue-100 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
          >
            <RotateCcw size={13} />
            Reset Demo Data
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-xl border border-[#e91637]/60 bg-[#e91637]/20 hover:bg-[#e91637] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
          >
            <LogOut size={14} />
            Keluar Sesi
          </button>
        </div>
      </aside>

      {/* Right Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar with Quick Role Switcher */}
        <header className="bg-white border-t-[3px] border-t-[#e91637] border-b border-blue-100 px-4 sm:px-6 py-3 sticky top-0 z-30 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-6 rounded-full bg-[#e91637] hidden sm:inline-block" />
              <h1 className="text-base sm:text-lg font-bold text-[#0d3b6c]">
                {activeNavObj?.label || 'Dashboard OCEP'}
              </h1>
            </div>

            {/* 1-Click Quick Role Switcher Pill Bar */}
            <div className="flex flex-wrap items-center gap-1.5 bg-blue-50/80 p-1 rounded-xl border border-blue-100">
              <span className="text-[11px] font-bold text-[#15569d] px-2 hidden sm:inline">
                Demo Role:
              </span>
              {DEMO_ACCOUNTS.map((acc) => {
                const active = currentUser.role === acc.role;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => handleQuickRoleSwitch(acc.role, acc.userId)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                      active
                        ? 'bg-[#e91637] text-white shadow-2xs'
                        : 'text-[#0d3b6c] hover:bg-white'
                    }`}
                  >
                    {acc.role === 'koordinator'
                      ? 'Koordinator'
                      : acc.role === 'kaprodi'
                      ? 'Kaprodi'
                      : acc.role === 'mentor'
                      ? 'Mentor'
                      : 'Mahasiswa'}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => refreshFromMySQL(false)}
                disabled={dbSyncing}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  dbConnected
                    ? 'bg-blue-50 text-[#0d3b6c] border-blue-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <RefreshCw size={13} className={dbSyncing ? 'animate-spin' : ''} />
                <span className="hidden md:inline">
                  {dbConnected ? 'MySQL Aktif' : 'Store Lokal'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="lg:hidden p-2 rounded-xl border border-[#fecdd3] bg-[#fff1f2] text-[#e91637]"
                title="Keluar"
              >
                <LogOut size={15} />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content Container */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6 pb-8">
          {/* ================================================================
              A. ROLE: MAHASISWA (STRICT PRIVACY RULE ENFORCED)
             ================================================================ */}
          {currentUser.role === 'mahasiswa' && (
            <>
              {/* 1. MAHASISWA: DASHBOARD & PENGUMUMAN */}
              {activeTab === 'mhs-dashboard' && (
                <div className="space-y-6">
                  {/* Status Ringkas Pendaftaran (TANPA Seleksi Kaprodi, TANPA Absensi, TANPA Kelulusan) */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-blue-100 border-t-[3px] border-t-[#15569d] shadow-2xs">
                      <div className="text-xs font-semibold text-[#15569d] mb-1">
                        Nomor Registrasi OCEP
                      </div>
                      <div className="text-lg font-bold text-[#0d3b6c] font-mono">
                        {getStudentRegNumber(currentUser)}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Periode: {data.activePeriod?.name}
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-blue-100 border-t-[3px] border-t-[#e91637] shadow-2xs">
                      <div className="text-xs font-semibold text-slate-500 mb-1.5">
                        Status Pengajuan & Berkas Administrasi
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          status={currentUser.statusPengajuan || 'diajukan'}
                          label={
                            currentUser.statusPengajuan === 'draft'
                              ? 'Draft Belum Diajukan'
                              : 'Diajukan'
                          }
                        />
                        <StatusBadge
                          status={currentUser.statusVerifAdmin || 'menunggu'}
                          label={currentUser.verificationStatus || 'Menunggu Verifikasi'}
                        />
                      </div>
                      {currentUser.statusVerifAdmin === 'revisi' && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('mhs-pendaftaran')}
                          className="mt-2 text-xs font-bold text-orange-700 hover:underline inline-flex items-center gap-1"
                        >
                          Lihat Catatan Revisi & Ajukan Ulang →
                        </button>
                      )}
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                      <div className="text-xs font-semibold text-slate-500 mb-1">
                        Penempatan Kelas & Kelompok
                      </div>
                      {currentUser.classId ? (
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {data.classes.find((c) => c.id === currentUser.classId)?.name}
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {data.groups.find((g) => g.id === currentUser.groupId)?.name ||
                              'Menunggu pembagian kelompok diskusi oleh Mentor'}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 mt-1">
                          Menunggu penempatan kelas oleh Koordinator OCEP.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Daftar Pengumuman & Link Zoom */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div>
                        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                          <Bell size={18} className="text-blue-800" />
                          Pengumuman Resmi & Jadwal Link Zoom Pertemuan
                        </h2>
                        <p className="text-xs text-slate-500">
                          Klik tombol Salin atau Buka Link Zoom untuk mengikuti sesi pertukaran budaya bersama rekan Jepang.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(data.announcements || [])
                        .filter(
                          (ann) =>
                            !ann.classId ||
                            ann.targetClass === 'Semua Kelas' ||
                            ann.classId === currentUser.classId
                        )
                        .map((ann) => (
                        <div
                          key={ann.id}
                          className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-4"
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-900">
                                {ann.targetClass || 'Semua Kelas'}
                              </span>
                              <span className="text-xs font-semibold text-slate-500">
                                {ann.date}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-slate-900 mb-1.5">
                              {ann.title}
                            </h3>
                            <p className="text-xs text-slate-600 leading-relaxed mb-3">
                              {ann.note}
                            </p>
                            <div className="flex flex-wrap gap-3 text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200">
                              <span>
                                <strong>Meeting ID:</strong> {ann.meetingId || '-'}
                              </span>
                              <span>
                                <strong>Passcode:</strong> {ann.passcode || '-'}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(ann.zoomLink || '');
                                showToast('Link Zoom berhasil disalin ke clipboard!');
                              }}
                              className="flex-1 py-2 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                            >
                              <Copy size={14} />
                              Salin Link Zoom
                            </button>
                            <a
                              href={ann.zoomLink}
                              target="_blank"
                              rel="noreferrer"
                              className="flex-1 py-2 px-3 rounded-xl bg-[#e91637] hover:bg-[#cc102f] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                            >
                              <ExternalLink size={14} />
                              Buka Link Zoom
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 2. MAHASISWA: FORMULIR PENDAFTARAN MULTI-PERIODE */}
              {activeTab === 'mhs-pendaftaran' && (
                <div className="space-y-6">
                  {/* Kotak Catatan Revisi dari Koordinator jika statusVerifAdmin === 'revisi' */}
                  {currentUser.statusVerifAdmin === 'revisi' && (
                    <div className="p-5 rounded-2xl bg-orange-50 border border-orange-300 text-orange-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm font-bold text-orange-900">
                          <AlertTriangle size={18} className="text-orange-600" />
                          Berkas Pendaftaran Memerlukan Revisi dari Koordinator
                        </div>
                        <p className="text-xs text-orange-800 leading-relaxed">
                          <strong>Catatan Verifikator:</strong>{' '}
                          {currentUser.catatanVerifAdmin ||
                            'Mohon perbaiki dan unggah ulang berkas persyaratan yang diminta.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveStudentProfileAndRegistration('diajukan')}
                        className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shrink-0 flex items-center gap-1.5 shadow-xs transition"
                      >
                        <Send size={14} />
                        Ajukan Ulang Berkas
                      </button>
                    </div>
                  )}

                  {/* Banner Unduh Template Surat Komitmen */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Unduh Template Resmi Surat Komitmen & Panduan OCEP
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Unduh template dari Koordinator, tanda tangani, lalu unggah kembali pada kolom berkas di bawah.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(data.templates || [])
                        .filter((tpl) => tpl.isActive !== false)
                        .map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              type: 'template',
                              title: tpl.title,
                              fileName: tpl.fileName,
                              student: currentUser,
                            })
                          }
                          className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-xs font-bold inline-flex items-center gap-1.5 transition"
                        >
                          <Download size={14} />
                          Unduh {tpl.category} ({tpl.version || 'v1.0'})
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Formulir Biodata & Berkas Multi-Periode */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          Formulir Pendaftaran Multi-Periode OCEP
                        </h2>
                        <p className="text-xs text-slate-500">
                          Pastikan biodata dan ke-3 berkas administrasi telah lengkap sebelum klik Kirim Pendaftaran.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          status={currentUser.statusPengajuan || 'diajukan'}
                          label={
                            currentUser.statusPengajuan === 'draft'
                              ? 'Status: Draft'
                              : 'Status: Diajukan'
                          }
                        />
                        <StatusBadge
                          status={currentUser.statusVerifAdmin || 'menunggu'}
                          label={currentUser.verificationStatus || 'Menunggu Verifikasi'}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Pilih Periode Pendaftaran OCEP
                        </label>
                        <select
                          value={selectedPeriodId}
                          onChange={(e) => setSelectedPeriodId(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white font-medium"
                        >
                          {(data.periods || []).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.status.toUpperCase()})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          NIM Mahasiswa
                        </label>
                        <input
                          type="text"
                          value={profileForm.nim}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, nim: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Lengkap
                        </label>
                        <input
                          type="text"
                          value={profileForm.name}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, name: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Email Kampus
                        </label>
                        <input
                          type="email"
                          value={profileForm.email}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, email: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          No. Telepon / WhatsApp
                        </label>
                        <input
                          type="text"
                          value={profileForm.phone}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, phone: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Dosen Penasihat Akademik (PA)
                        </label>
                        <input
                          type="text"
                          value={profileForm.dosenPa}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, dosenPa: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                    </div>

                    {/* Upload 3 Berkas */}
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                        Unggah Berkas Persyaratan (KTM, Jadwal Kuliah, Surat Komitmen Bertanda Tangan)
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {[
                          { key: 'ktm', title: '1. Kartu Tanda Mahasiswa (KTM)', accept: '.pdf,.jpg,.jpeg,.png' },
                          { key: 'jadwal', title: '2. Jadwal Kuliah Semester Aktif', accept: '.pdf,.jpg,.jpeg,.png' },
                          { key: 'komitmen', title: '3. Surat Komitmen Bertanda Tangan', accept: '.pdf,.doc,.docx' },
                        ].map((docItem) => {
                          const docObj = currentUser.documents?.[docItem.key];
                          return (
                            <div
                              key={docItem.key}
                              className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3"
                            >
                              <div>
                                <div className="text-xs font-bold text-slate-800 mb-1">
                                  {docItem.title}
                                </div>
                                {docObj?.name ? (
                                  <div className="text-xs text-emerald-800 font-medium break-all bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg">
                                    {docObj.name}
                                  </div>
                                ) : (
                                  <div className="text-xs text-slate-500 italic">
                                    Belum ada file diunggah
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                {docObj?.name && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewDoc({
                                        type: docItem.key,
                                        title: docItem.title,
                                        fileName: docObj.name,
                                        fileUrl: docObj.url,
                                        uploadedAt: docObj.uploadedAt,
                                        statement: docObj.statement,
                                        student: currentUser,
                                      })
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                                  >
                                    <Eye size={13} />
                                    Pratinjau
                                  </button>
                                )}
                                <label className="px-3 py-1.5 rounded-lg bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1">
                                  <Upload size={13} />
                                  <span>Pilih File</span>
                                  <input
                                    type="file"
                                    accept={docItem.accept}
                                    className="hidden"
                                    onChange={(e) =>
                                      handleStudentUploadDoc(
                                        docItem.key,
                                        e.target.files?.[0]
                                      )
                                    }
                                  />
                                </label>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Pernyataan Komitmen Peserta OCEP
                      </label>
                      <textarea
                        rows={2}
                        value={mhsCommitmentInput}
                        onChange={(e) => setMhsCommitmentInput(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>

                    {/* Dua Tombol Aksi Berfungsi: Simpan Draft & Kirim Pendaftaran / Ajukan Ulang */}
                    <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => handleSaveStudentProfileAndRegistration('draft')}
                        className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition"
                      >
                        Simpan Draft
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveStudentProfileAndRegistration('diajukan')}
                        className="px-5 py-2.5 rounded-xl bg-[#e91637] hover:bg-[#cc102f] text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition"
                      >
                        <Send size={14} />
                        {currentUser.statusVerifAdmin === 'revisi'
                          ? 'Ajukan Ulang Perbaikan Berkas'
                          : 'Kirim Pendaftaran'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. MAHASISWA: MATERI & KELAS SAYA */}
              {activeTab === 'mhs-materi' && (
                <div className="space-y-6">
                  {/* Info Kelas & Kelompok */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6">
                    <h2 className="text-base font-bold text-slate-900 mb-4">
                      Informasi Kelas & Kelompok Diskusi Saya
                    </h2>
                    {currentUser.classId ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {(() => {
                          const myClass = data.classes.find(
                            (c) => c.id === currentUser.classId
                          );
                          const myGroup = data.groups.find(
                            (g) => g.id === currentUser.groupId
                          );
                          return (
                            <>
                              <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1.5">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                                  Kelas Terdaftar
                                </span>
                                <div className="text-base font-bold text-slate-900">
                                  {myClass?.name}
                                </div>
                                <div className="text-xs text-slate-600">
                                  Jadwal: <strong>{myClass?.schedule || `${myClass?.day}, ${myClass?.time}`}</strong>
                                </div>
                                <div className="text-xs text-slate-600">
                                  Mentor Pengampu: <strong>{myClass?.mentor}</strong>
                                </div>
                                {myClass?.zoomLink && (
                                  <div className="pt-2">
                                    <a
                                      href={myClass.zoomLink}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#15569d] text-white text-xs font-semibold"
                                    >
                                      <Video size={13} />
                                      Buka Zoom Kelas
                                    </a>
                                  </div>
                                )}
                              </div>

                              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1.5">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                                  Kelompok Diskusi Kecil (Breakout)
                                </span>
                                {myGroup ? (
                                  <>
                                    <div className="text-base font-bold text-slate-900">
                                      {myGroup.name}
                                    </div>
                                    <div className="text-xs text-slate-600">
                                      Topik: <strong>{myGroup.topic}</strong>
                                    </div>
                                    <div className="text-xs text-slate-600">
                                      Fasilitator: <strong>{myGroup.facilitator}</strong>
                                    </div>
                                    {myGroup.waLink && (
                                      <div className="pt-2">
                                        <a
                                          href={myGroup.waLink}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
                                        >
                                          <ExternalLink size={13} />
                                          Grup WhatsApp Kelompok
                                        </a>
                                      </div>
                                    )}
                                  </>
                                ) : (
                                  <div className="text-xs text-slate-600 pt-1">
                                    Anda sudah berada di dalam kelas, menunggu Mentor membagikan sub-kelompok diskusi.
                                  </div>
                                )}
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-slate-100 text-xs text-slate-600">
                        Anda belum ditempatkan ke dalam kelas. Penempatan kelas dilakukan oleh Koordinator setelah proses verifikasi dan seleksi selesai.
                      </div>
                    )}
                  </div>

                  {/* Daftar Materi Pembelajaran */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6">
                    <h2 className="text-base font-bold text-slate-900 mb-1">
                      Modul & Materi Pembelajaran Kelas
                    </h2>
                    <p className="text-xs text-slate-500 mb-4">
                      Daftar materi percakapan bahasa Inggris dan pertukaran budaya yang diunggah oleh Koordinator.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {(() => {
                        const myMaterials = currentUser.classId
                          ? (data.materials || []).filter(
                              (mat) => mat.classId === currentUser.classId
                            )
                          : [];
                        if (myMaterials.length === 0) {
                          return (
                            <div className="md:col-span-3 p-5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                              {currentUser.classId
                                ? 'Belum ada modul materi yang diunggah Koordinator untuk kelas Anda.'
                                : 'Materi pembelajaran akan muncul setelah Anda ditempatkan ke dalam kelas.'}
                            </div>
                          );
                        }
                        return myMaterials.map((mat) => (
                          <div
                            key={mat.id}
                            className="p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-3 hover:border-blue-300 transition"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                                  {mat.category}
                                </span>
                                <span className="text-[11px] font-mono text-slate-400">
                                  {mat.fileType}
                                </span>
                              </div>
                              <h3 className="text-sm font-bold text-slate-900 mb-1">
                                {mat.title}
                              </h3>
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {mat.description}
                              </p>
                            </div>
                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                              <span className="text-[11px] text-slate-400 truncate max-w-[140px]">
                                {mat.fileName}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewDoc({
                                    type: 'materi',
                                    title: mat.title,
                                    fileName: mat.fileName,
                                    fileUrl: mat.fileUrl,
                                    student: currentUser,
                                  })
                                }
                                className="px-3 py-1.5 rounded-lg bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-semibold inline-flex items-center gap-1"
                              >
                                <Download size={13} />
                                Lihat / Unduh
                              </button>
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {/* 4. MAHASISWA: EDIT PROFIL & DOKUMEN PRIBADI */}
              {activeTab === 'mhs-profil' && (
                <div className="space-y-6">
                  <div className="bg-white rounded-2xl border border-slate-200 p-6">
                    <h2 className="text-base font-bold text-slate-900 mb-1">
                      Edit Profil Mahasiswa & Dokumen Pribadi
                    </h2>
                    <p className="text-xs text-slate-500 mb-4">
                      Perubahan data profil Anda tersimpan otomatis di sesi browser (anti-hilang saat refresh F5).
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          NIM
                        </label>
                        <input
                          type="text"
                          value={profileForm.nim}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, nim: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Lengkap
                        </label>
                        <input
                          type="text"
                          value={profileForm.name}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, name: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Email Kampus
                        </label>
                        <input
                          type="email"
                          value={profileForm.email}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, email: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          No. Telepon / WhatsApp
                        </label>
                        <input
                          type="text"
                          value={profileForm.phone}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, phone: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Dosen PA
                        </label>
                        <input
                          type="text"
                          value={profileForm.dosenPa}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, dosenPa: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveStudentProfileAndRegistration(null)}
                      className="px-4 py-2 rounded-xl bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Check size={14} />
                      Simpan Perubahan Profil
                    </button>
                  </div>

                  {/* Kartu Bukti Pendaftaran (Mode Mahasiswa: hanya menampilkan Bukti Pendaftaran, tanpa status kelulusan/seleksi) */}
                  <CredentialsView
                    student={currentUser}
                    classes={data.classes}
                    groups={data.groups}
                    viewerRole="mahasiswa"
                    onNotify={showToast}
                  />
                </div>
              )}
            </>
          )}

          {/* ================================================================
              B. ROLE: KOORDINATOR (ADMIN / PENGELOLA)
             ================================================================ */}
          {currentUser.role === 'koordinator' && (
            <>
              {/* 1. KOORDINATOR: DASHBOARD MONITORING */}
              {activeTab === 'krd-dashboard' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-blue-100 border-t-[3px] border-t-[#15569d] shadow-2xs">
                      <div className="text-xs font-semibold text-[#15569d]">
                        Total Pendaftar Mahasiswa
                      </div>
                      <div className="text-2xl font-bold text-[#0d3b6c] mt-1">
                        {students.length}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {validVerifCount} Valid · {revisiVerifCount} Revisi
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-[#fecdd3] border-t-[3px] border-t-[#e91637] shadow-2xs">
                      <div className="text-xs font-semibold text-[#e91637]">
                        Berkas Menunggu Verifikasi
                      </div>
                      <div className="text-2xl font-bold text-[#0d3b6c] mt-1">
                        {pendingVerifCount}
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('krd-verifikasi')}
                        className="text-xs font-bold text-[#e91637] hover:underline mt-1 inline-block"
                      >
                        Periksa Antrean Berkas →
                      </button>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-blue-100 border-t-[3px] border-t-[#15569d] shadow-2xs">
                      <div className="text-xs font-semibold text-[#15569d]">
                        Kuota Kelas Terisi
                      </div>
                      <div className="text-2xl font-bold text-[#0d3b6c] mt-1">
                        {totalFilledAllClasses} / {totalQuotaAllClasses}
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('krd-kelas')}
                        className="text-xs font-bold text-[#15569d] hover:underline mt-1 inline-block"
                      >
                        Kelola Kelas & Plotting →
                      </button>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-[#fecdd3] border-t-[3px] border-t-[#e91637] shadow-2xs">
                      <div className="text-xs font-semibold text-[#e91637]">
                        Rekap Kehadiran & Kelulusan
                      </div>
                      <div className="text-2xl font-bold text-[#0d3b6c] mt-1">
                        {data.attendance.filter((a) => a.status === 'Hadir').length} Hadir
                      </div>
                      <div className="text-xs text-slate-600 mt-1">
                        {students.filter((s) => s.statusKelulusan === 'lulus').length} Peserta Dinyatakan Lulus
                      </div>
                    </div>
                  </div>

                  {/* Tabel Ringkas Rekap Keaktifan & Status Alur Peserta per Periode */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          Monitoring End-to-End Peserta OCEP per Periode
                        </h2>
                        <p className="text-xs text-slate-500">
                          Pantau progres setiap mahasiswa mulai dari Verifikasi Admin, Seleksi Kaprodi, Plotting Kelas, hingga Kehadiran.
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 uppercase">
                            <th className="py-3 px-3">Mahasiswa</th>
                            <th className="py-3 px-3">Verifikasi Admin</th>
                            <th className="py-3 px-3">Seleksi Kaprodi</th>
                            <th className="py-3 px-3">Kelas & Kelompok</th>
                            <th className="py-3 px-3">Rekap Hadir</th>
                            <th className="py-3 px-3">Status Akhir</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {students.map((s) => {
                            const cls = data.classes.find((c) => c.id === s.classId);
                            const grp = data.groups.find((g) => g.id === s.groupId);
                            const attRecords = data.attendance.filter(
                              (a) => a.studentId === s.id
                            );
                            const hadirCount = attRecords.filter(
                              (a) => a.status === 'Hadir'
                            ).length;
                            return (
                              <tr key={s.id} className="hover:bg-slate-50">
                                <td className="py-3 px-3">
                                  <div className="font-bold text-slate-900">{s.name}</div>
                                  <div className="text-slate-500 font-mono">{s.nim}</div>
                                </td>
                                <td className="py-3 px-3">
                                  <StatusBadge
                                    status={s.statusVerifAdmin}
                                    label={s.verificationStatus}
                                  />
                                </td>
                                <td className="py-3 px-3">
                                  <StatusBadge
                                    status={s.statusSeleksiProdi}
                                    label={s.selectionStatus || 'Menunggu'}
                                  />
                                </td>
                                <td className="py-3 px-3">
                                  {cls ? (
                                    <div>
                                      <div className="font-semibold text-slate-800">
                                        {cls.name}
                                      </div>
                                      <div className="text-slate-500">
                                        {grp?.name || 'Belum masuk kelompok'}
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-slate-400">Belum diplot</span>
                                  )}
                                </td>
                                <td className="py-3 px-3 font-semibold text-slate-700">
                                  {hadirCount} / {attRecords.length} sesi
                                </td>
                                <td className="py-3 px-3">
                                  <StatusBadge
                                    status={s.statusKelulusan || 'aktif'}
                                    label={s.completionStatus || 'Aktif'}
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. KOORDINATOR: MANAJEMEN PERIODE & TEMPLATE DOKUMEN */}
              {activeTab === 'krd-periode' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Kolom Kiri: CRUD Periode OCEP */}
                  <div className="lg:col-span-7 space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 p-6">
                      <h2 className="text-base font-bold text-slate-900 mb-1">
                        Manajemen Periode OCEP
                      </h2>
                      <p className="text-xs text-slate-500 mb-4">
                        Kelola siklus periode: Draft, Pendaftaran, Berjalan, Selesai, atau Ditutup.
                      </p>

                      <form onSubmit={handleCreatePeriod} className="space-y-3 mb-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-xs font-bold text-slate-800">
                          {editingPeriodId ? 'Edit Data Periode OCEP' : '+ Buka Periode Baru'}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="sm:col-span-2">
                            <input
                              type="text"
                              placeholder="Nama Periode (mis: Batch 3 - Semester Ganjil 2027/2028)"
                              value={newPeriodForm.name}
                              onChange={(e) =>
                                setNewPeriodForm({ ...newPeriodForm, name: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-0.5">
                              Buka Pendaftaran
                            </label>
                            <input
                              type="date"
                              value={newPeriodForm.openRegDate}
                              onChange={(e) =>
                                setNewPeriodForm({
                                  ...newPeriodForm,
                                  openRegDate: e.target.value,
                                })
                              }
                              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-0.5">
                              Tutup Pendaftaran
                            </label>
                            <input
                              type="date"
                              value={newPeriodForm.closeRegDate}
                              onChange={(e) =>
                                setNewPeriodForm({
                                  ...newPeriodForm,
                                  closeRegDate: e.target.value,
                                })
                              }
                              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-0.5">
                              Tanggal Mulai Program
                            </label>
                            <input
                              type="date"
                              value={newPeriodForm.startDate}
                              onChange={(e) =>
                                setNewPeriodForm({
                                  ...newPeriodForm,
                                  startDate: e.target.value,
                                })
                              }
                              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-0.5">
                              Tanggal Selesai Program
                            </label>
                            <input
                              type="date"
                              value={newPeriodForm.endDate}
                              onChange={(e) =>
                                setNewPeriodForm({
                                  ...newPeriodForm,
                                  endDate: e.target.value,
                                })
                              }
                              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <select
                            value={newPeriodForm.status}
                            onChange={(e) =>
                              setNewPeriodForm({ ...newPeriodForm, status: e.target.value })
                            }
                            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-semibold"
                          >
                            <option value="draft">Draft</option>
                            <option value="pendaftaran">Pendaftaran</option>
                            <option value="berjalan">Berjalan</option>
                            <option value="selesai">Selesai</option>
                            <option value="ditutup">Ditutup</option>
                          </select>
                          <div className="flex items-center gap-2">
                            {editingPeriodId && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPeriodId(null);
                                  setNewPeriodForm({
                                    name: '',
                                    openRegDate: '2026-10-01',
                                    closeRegDate: '2026-10-31',
                                    startDate: '2026-11-01',
                                    endDate: '2026-12-20',
                                    status: 'pendaftaran',
                                  });
                                }}
                                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                              >
                                Batal
                              </button>
                            )}
                            <button
                              type="submit"
                              className="px-4 py-2 rounded-xl bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-bold inline-flex items-center gap-1.5"
                            >
                              <Plus size={14} />
                              {editingPeriodId ? 'Simpan Perubahan' : 'Tambah Periode'}
                            </button>
                          </div>
                        </div>
                      </form>

                      <div className="space-y-3">
                        {(data.periods || []).map((prd) => (
                          <div
                            key={prd.id}
                            className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm font-bold text-slate-900">
                                  {prd.name}
                                </span>
                                <StatusBadge status={prd.status} />
                              </div>
                              <div className="text-xs text-slate-500">
                                Registrasi: {prd.openRegDate} s/d {prd.closeRegDate} · Pelaksanaan:{' '}
                                {prd.startDate} s/d {prd.endDate}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <select
                                value={prd.status}
                                onChange={(e) =>
                                  handleChangePeriodStatus(prd.id, e.target.value)
                                }
                                className="px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                              >
                                <option value="draft">Draft</option>
                                <option value="pendaftaran">Pendaftaran</option>
                                <option value="berjalan">Berjalan</option>
                                <option value="selesai">Selesai</option>
                                <option value="ditutup">Ditutup</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPeriodId(prd.id);
                                  setNewPeriodForm({
                                    name: prd.name,
                                    openRegDate: prd.openRegDate,
                                    closeRegDate: prd.closeRegDate,
                                    startDate: prd.startDate,
                                    endDate: prd.endDate,
                                    status: prd.status,
                                  });
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePeriod(prd)}
                                className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                                title="Hapus Periode"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Kolom Kanan: Template Dokumen Komitmen */}
                  <div className="lg:col-span-5 space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 p-6">
                      <h2 className="text-base font-bold text-slate-900 mb-1">
                        Template Surat Komitmen & Panduan
                      </h2>
                      <p className="text-xs text-slate-500 mb-4">
                        Unggah file template resmi untuk diunduh oleh mahasiswa saat mendaftar.
                      </p>

                      <form onSubmit={handleCreateTemplate} className="space-y-3 mb-5 p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <input
                          type="text"
                          placeholder="Judul Dokumen Template"
                          value={newTemplateForm.title}
                          onChange={(e) =>
                            setNewTemplateForm({ ...newTemplateForm, title: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={newTemplateForm.category}
                            onChange={(e) =>
                              setNewTemplateForm({
                                ...newTemplateForm,
                                category: e.target.value,
                              })
                            }
                            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                          >
                            <option value="Template Komitmen">Template Komitmen</option>
                            <option value="Dokumen Panduan">Dokumen Panduan</option>
                          </select>
                          <input
                            type="text"
                            placeholder="Versi (v1.0)"
                            value={newTemplateForm.version}
                            onChange={(e) =>
                              setNewTemplateForm({
                                ...newTemplateForm,
                                version: e.target.value,
                              })
                            }
                            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                          />
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Deskripsi instruksi penggunaan dokumen..."
                          value={newTemplateForm.description}
                          onChange={(e) =>
                            setNewTemplateForm({
                              ...newTemplateForm,
                              description: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <label className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold cursor-pointer">
                            {newTemplateForm.file
                              ? newTemplateForm.file.name
                              : 'Pilih File (.docx/.pdf)'}
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx"
                              className="hidden"
                              onChange={(e) =>
                                setNewTemplateForm({
                                  ...newTemplateForm,
                                  file: e.target.files?.[0] || null,
                                })
                              }
                            />
                          </label>
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-[#15569d] text-white text-xs font-bold"
                          >
                            Unggah Template
                          </button>
                        </div>
                      </form>

                      <div className="space-y-2.5">
                        {(data.templates || []).map((tpl) => (
                          <div
                            key={tpl.id}
                            className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <div className="text-xs font-bold text-slate-900 truncate">
                                  {tpl.title}
                                </div>
                                <StatusBadge
                                  status={tpl.isActive === false ? 'nonaktif' : 'aktif'}
                                  label={tpl.isActive === false ? 'Nonaktif' : 'Aktif'}
                                />
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {tpl.fileName} · {tpl.version || 'v1.0'}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewDoc({
                                    type: 'template',
                                    title: tpl.title,
                                    fileName: tpl.fileName,
                                    fileUrl: tpl.fileUrl,
                                  })
                                }
                                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                              >
                                Lihat
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleTemplateActive(tpl)}
                                className="px-2 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700"
                              >
                                {tpl.isActive === false ? 'Aktifkan' : 'Nonaktifkan'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTemplate(tpl)}
                                className="p-1 rounded-lg text-rose-600 hover:bg-rose-50"
                                title="Hapus Template"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. KOORDINATOR: VERIFIKASI ADMINISTRASI PENDAFTARAN */}
              {activeTab === 'krd-verifikasi' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Antrean Verifikasi Berkas Administrasi Pendaftaran
                      </h2>
                      <p className="text-xs text-slate-500">
                        Klik tombol <strong>Periksa Berkas</strong> untuk meninjau KTM, Jadwal Kuliah, dan Surat Komitmen serta menetapkan status Valid, Revisi, atau Tolak.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {[
                        { id: 'all', label: `Semua (${submittedStudents.length})` },
                        { id: 'menunggu', label: `Menunggu (${pendingVerifCount})` },
                        { id: 'revisi', label: `Revisi (${revisiVerifCount})` },
                        { id: 'valid', label: `Valid (${validVerifCount})` },
                        { id: 'ditolak', label: 'Ditolak' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setVerifFilter(tab.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                            verifFilter === tab.id
                              ? 'bg-[#15569d] text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="relative max-w-sm">
                    <Search
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      placeholder="Cari NIM atau nama mahasiswa..."
                      value={verifSearch}
                      onChange={(e) => setVerifSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 uppercase">
                          <th className="py-3 px-3">No. Reg & Mahasiswa</th>
                          <th className="py-3 px-3">Dosen PA & Kontak</th>
                          <th className="py-3 px-3">Kelengkapan 3 Berkas</th>
                          <th className="py-3 px-3">Status Verifikasi</th>
                          <th className="py-3 px-3 text-right">Aksi Verifikator</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredVerifStudents.map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50">
                            <td className="py-3.5 px-3">
                              <div className="font-mono text-[11px] text-blue-800 font-bold">
                                {getStudentRegNumber(s)}
                              </div>
                              <div className="font-bold text-slate-900 text-sm">
                                {s.name}
                              </div>
                              <div className="text-slate-500">NIM: {s.nim}</div>
                            </td>
                            <td className="py-3.5 px-3">
                              <div className="font-medium text-slate-800">{s.dosenPa}</div>
                              <div className="text-slate-500">{s.email}</div>
                              <div className="text-slate-500">{s.phone}</div>
                            </td>
                            <td className="py-3.5 px-3">
                              <div className="flex flex-wrap gap-1.5">
                                {['ktm', 'jadwal', 'komitmen'].map((k) => (
                                  <button
                                    key={k}
                                    type="button"
                                    onClick={() =>
                                      setPreviewDoc({
                                        type: k,
                                        title: `Berkas ${k.toUpperCase()} - ${s.name}`,
                                        fileName: s.documents?.[k]?.name,
                                        fileUrl: s.documents?.[k]?.url,
                                        statement: s.documents?.[k]?.statement,
                                        student: s,
                                      })
                                    }
                                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 font-semibold uppercase text-[10px]"
                                  >
                                    {k}
                                  </button>
                                ))}
                              </div>
                            </td>
                            <td className="py-3.5 px-3">
                              <StatusBadge
                                status={s.statusVerifAdmin}
                                label={s.verificationStatus}
                              />
                              {s.catatanVerifAdmin && (
                                <div className="text-[11px] text-slate-500 mt-1 max-w-xs truncate">
                                  Catatan: {s.catatanVerifAdmin}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setVerifyModalStudentId(s.id);
                                  setVerifyNoteInput(s.catatanVerifAdmin || '');
                                }}
                                className="px-3.5 py-2 rounded-xl bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-bold inline-flex items-center gap-1.5"
                              >
                                <Eye size={14} />
                                Periksa Berkas
                              </button>
                            </td>
                          </tr>
                        ))}
                        {filteredVerifStudents.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                              Tidak ada data pendaftar yang sesuai dengan filter atau kata kunci pencarian.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 4. KOORDINATOR: MANAJEMEN KELAS, KUOTA & PLOTTING PESERTA */}
              {activeTab === 'krd-kelas' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Form Tambah / Edit Kelas */}
                    <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6">
                      <h2 className="text-base font-bold text-slate-900 mb-1">
                        {editingClassId ? 'Edit Kelas & Kuota' : 'Buat Kelas Baru & Tetapkan Mentor'}
                      </h2>
                      <p className="text-xs text-slate-500 mb-4">
                        Atur jadwal hari/jam, kuota maksimal peserta, link Zoom kelas, dan Mentor pengampu.
                      </p>

                      <form onSubmit={handleSaveClass} className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Periode OCEP
                          </label>
                          <select
                            value={newClassForm.periodId}
                            onChange={(e) =>
                              setNewClassForm({ ...newClassForm, periodId: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                          >
                            {(data.periods || []).map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Nama Kelas *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Contoh: Batch 1 - Sakura Class"
                            value={newClassForm.name}
                            onChange={(e) =>
                              setNewClassForm({ ...newClassForm, name: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Hari
                            </label>
                            <input
                              type="text"
                              value={newClassForm.day}
                              onChange={(e) =>
                                setNewClassForm({ ...newClassForm, day: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Jam Pelaksanaan
                            </label>
                            <input
                              type="text"
                              value={newClassForm.time}
                              onChange={(e) =>
                                setNewClassForm({ ...newClassForm, time: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Pilih Mentor Pengampu
                            </label>
                            <select
                              value={newClassForm.mentorId}
                              onChange={(e) =>
                                setNewClassForm({ ...newClassForm, mentorId: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                            >
                              {mentors.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Kuota Maksimal
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={newClassForm.quota}
                              onChange={(e) =>
                                setNewClassForm({ ...newClassForm, quota: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Link Zoom Kelas
                          </label>
                          <input
                            type="url"
                            value={newClassForm.zoomLink}
                            onChange={(e) =>
                              setNewClassForm({ ...newClassForm, zoomLink: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                          />
                        </div>

                        <div className="flex items-center gap-2 pt-2">
                          {editingClassId && (
                            <button
                              type="button"
                              onClick={() => setEditingClassId(null)}
                              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                            >
                              Batal
                            </button>
                          )}
                          <button
                            type="submit"
                            className="flex-1 py-2.5 px-4 rounded-xl bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-bold"
                          >
                            {editingClassId ? 'Simpan Perubahan Kelas' : '+ Buat Kelas Baru'}
                          </button>
                        </div>
                      </form>
                    </div>

                    {/* Daftar Kelas & Indikator Sisa Kuota Real-Time */}
                    <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                      <h2 className="text-base font-bold text-slate-900">
                        Daftar Kelas Aktif & Indikator Sisa Kuota Real-Time
                      </h2>
                      <div className="space-y-3">
                        {data.classes.map((cls) => {
                          const enrolled = students.filter((s) => s.classId === cls.id);
                          const quota = Number(cls.quota || 25);
                          const remaining = Math.max(0, quota - enrolled.length);
                          const pct = Math.min(100, Math.round((enrolled.length / quota) * 100));
                          return (
                            <div
                              key={cls.id}
                              className="p-4 rounded-xl border border-slate-200 space-y-3"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <h3 className="text-sm font-bold text-slate-900">
                                    {cls.name}
                                  </h3>
                                  <div className="text-xs text-slate-500">
                                    {cls.schedule} · Mentor: <strong>{cls.mentor}</strong>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingClassId(cls.id);
                                      setNewClassForm({
                                        periodId: cls.periodId || 'prd-2026-b1',
                                        name: cls.name,
                                        day: cls.day || 'Sabtu',
                                        time: cls.time || '09:00 - 11:00 WIB',
                                        mentorId: cls.mentorId || 'u-mentor-1',
                                        quota: cls.quota || 25,
                                        zoomLink: cls.zoomLink || '',
                                        level: cls.level || '',
                                      });
                                    }}
                                    className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-100"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteClass(cls)}
                                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>

                              <div>
                                <div className="flex justify-between text-xs font-semibold mb-1">
                                  <span className="text-slate-700">
                                    Terisi: {enrolled.length} / {quota} mahasiswa
                                  </span>
                                  <span
                                    className={
                                      remaining === 0 ? 'text-rose-600' : 'text-emerald-700'
                                    }
                                  >
                                    Sisa Kuota: {remaining} kursi
                                  </span>
                                </div>
                                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      remaining === 0 ? 'bg-rose-600' : 'bg-blue-800'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Antarmuka Plotting Peserta ke Kelas (Hanya Mahasiswa Valid & Lolos) */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          Plotting Peserta ke Kelas (Khusus Status Berkas VALID & Seleksi Kaprodi LOLOS)
                        </h2>
                        <p className="text-xs text-slate-500">
                          Pilih kelas pada dropdown untuk menempatkan mahasiswa. Sistem otomatis menolak jika kuota kelas penuh.
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {plotEligibleStudents.length} Mahasiswa Memenuhi Syarat Plotting
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 uppercase">
                            <th className="py-3 px-3">Mahasiswa</th>
                            <th className="py-3 px-3">Status Prasyarat</th>
                            <th className="py-3 px-3">Kelas Saat Ini</th>
                            <th className="py-3 px-3 text-right">Penempatan Kelas</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {plotEligibleStudents.map((s) => (
                            <tr key={s.id} className="hover:bg-slate-50">
                              <td className="py-3 px-3">
                                <div className="font-bold text-slate-900">{s.name}</div>
                                <div className="text-slate-500 font-mono">{s.nim}</div>
                              </td>
                              <td className="py-3 px-3 space-x-1.5">
                                <StatusBadge status="valid" label="Berkas Valid" />
                                <StatusBadge status="lolos" label="Lolos Kaprodi" />
                              </td>
                              <td className="py-3 px-3 font-semibold text-slate-800">
                                {data.classes.find((c) => c.id === s.classId)?.name || (
                                  <span className="text-amber-700">Belum Diplot ke Kelas</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-right">
                                <select
                                  value={s.classId || ''}
                                  onChange={(e) =>
                                    handlePlotStudentToClass(s.id, e.target.value)
                                  }
                                  className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                                >
                                  <option value="">-- Belum Diplot --</option>
                                  {data.classes.map((c) => {
                                    const count = students.filter(
                                      (st) => st.classId === c.id
                                    ).length;
                                    return (
                                      <option key={c.id} value={c.id}>
                                        {c.name} ({count}/{c.quota})
                                      </option>
                                    );
                                  })}
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. KOORDINATOR: MATERI & PENGUMUMAN ZOOM */}
              {activeTab === 'krd-materi-zoom' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Unggah Materi per Kelas */}
                  <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <h2 className="text-base font-bold text-slate-900">
                      Unggah Materi Pembelajaran Kelas
                    </h2>
                    <form onSubmit={handleUploadMaterial} className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <input
                        type="text"
                        placeholder="Judul Modul / Materi *"
                        value={newMaterialForm.title}
                        onChange={(e) =>
                          setNewMaterialForm({ ...newMaterialForm, title: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={newMaterialForm.classId}
                          onChange={(e) =>
                            setNewMaterialForm({ ...newMaterialForm, classId: e.target.value })
                          }
                          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        >
                          {data.classes.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Kategori Topik"
                          value={newMaterialForm.category}
                          onChange={(e) =>
                            setNewMaterialForm({ ...newMaterialForm, category: e.target.value })
                          }
                          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Deskripsi singkat materi..."
                        value={newMaterialForm.description}
                        onChange={(e) =>
                          setNewMaterialForm({
                            ...newMaterialForm,
                            description: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <label className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold cursor-pointer">
                          {newMaterialForm.file
                            ? newMaterialForm.file.name
                            : 'Pilih File PDF/PPTX'}
                          <input
                            type="file"
                            accept=".pdf,.ppt,.pptx,.doc,.docx"
                            className="hidden"
                            onChange={(e) =>
                              setNewMaterialForm({
                                ...newMaterialForm,
                                file: e.target.files?.[0] || null,
                              })
                            }
                          />
                        </label>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-[#15569d] text-white text-xs font-bold"
                        >
                          Unggah Materi
                        </button>
                      </div>
                    </form>

                    <div className="space-y-2.5">
                      {(data.materials || []).map((m) => (
                        <div
                          key={m.id}
                          className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-bold text-slate-900">{m.title}</div>
                            <div className="text-[11px] text-slate-500">
                              {data.classes.find((c) => c.id === m.classId)?.name || 'Semua Kelas'} ·{' '}
                              {m.fileName}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold">
                              {m.fileType}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteMaterial(m.id)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                              title="Hapus Materi"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Publikasi Pengumuman & Link Zoom */}
                  <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <h2 className="text-base font-bold text-slate-900">
                      Publikasikan Pengumuman & Link Zoom
                    </h2>
                    <form onSubmit={handleCreateAnnouncement} className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <input
                        type="text"
                        placeholder="Judul Pengumuman / Sesi Zoom *"
                        value={newAnnouncementForm.title}
                        onChange={(e) =>
                          setNewAnnouncementForm({
                            ...newAnnouncementForm,
                            title: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          placeholder="Hari, Tanggal & Jam"
                          value={newAnnouncementForm.date}
                          onChange={(e) =>
                            setNewAnnouncementForm({
                              ...newAnnouncementForm,
                              date: e.target.value,
                            })
                          }
                          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        />
                        <select
                          value={newAnnouncementForm.periodId || 'all'}
                          onChange={(e) =>
                            setNewAnnouncementForm({
                              ...newAnnouncementForm,
                              periodId: e.target.value,
                            })
                          }
                          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        >
                          <option value="all">Umum (Semua Periode)</option>
                          {(data.periods || []).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={newAnnouncementForm.targetClass}
                          onChange={(e) =>
                            setNewAnnouncementForm({
                              ...newAnnouncementForm,
                              targetClass: e.target.value,
                            })
                          }
                          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        >
                          <option value="Semua Kelas">Semua Kelas</option>
                          {data.classes.map((c) => (
                            <option key={c.id} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="url"
                        placeholder="Link Zoom Meeting (https://zoom.us/j/...) *"
                        value={newAnnouncementForm.zoomLink}
                        onChange={(e) =>
                          setNewAnnouncementForm({
                            ...newAnnouncementForm,
                            zoomLink: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Meeting ID"
                          value={newAnnouncementForm.meetingId}
                          onChange={(e) =>
                            setNewAnnouncementForm({
                              ...newAnnouncementForm,
                              meetingId: e.target.value,
                            })
                          }
                          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Passcode"
                          value={newAnnouncementForm.passcode}
                          onChange={(e) =>
                            setNewAnnouncementForm({
                              ...newAnnouncementForm,
                              passcode: e.target.value,
                            })
                          }
                          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Catatan tambahan..."
                        value={newAnnouncementForm.note}
                        onChange={(e) =>
                          setNewAnnouncementForm({
                            ...newAnnouncementForm,
                            note: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      />
                      <button
                        type="submit"
                        className="w-full py-2 rounded-xl bg-[#15569d] text-white text-xs font-bold"
                      >
                        Publikasikan Pengumuman Zoom
                      </button>
                    </form>

                    <div className="space-y-2.5">
                      {(data.announcements || []).map((a) => (
                        <div
                          key={a.id}
                          className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {a.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {a.targetClass} · {a.date}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteAnnouncement(a.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 6. KOORDINATOR: PENETAPAN KELULUSAN & RIWAYAT ALUMNI */}
              {activeTab === 'krd-kelulusan' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Penetapan Status Akhir Kelulusan & Riwayat Alumni OCEP
                      </h2>
                      <p className="text-xs text-slate-500">
                        Tetapkan status akhir <strong>Lulus</strong> atau <strong>Tidak Lulus</strong> bagi peserta yang telah ditempatkan di kelas.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={kelulusanPeriodFilter}
                        onChange={(e) => setKelulusanPeriodFilter(e.target.value)}
                        className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                      >
                        <option value="all">Semua Periode</option>
                        {(data.periods || []).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      {[
                        { id: 'all', label: 'Semua Peserta Kelas' },
                        { id: 'lulus', label: 'Riwayat Alumni Lulus' },
                        { id: 'aktif', label: 'Masih Aktif' },
                        { id: 'tidak_lulus', label: 'Tidak Lulus' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setKelulusanStatusFilter(f.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                            kelulusanStatusFilter === f.id
                              ? 'bg-[#15569d] text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 uppercase">
                          <th className="py-3 px-3">Peserta & Kelas</th>
                          <th className="py-3 px-3">Kehadiran</th>
                          <th className="py-3 px-3">Catatan Evaluasi Kelulusan</th>
                          <th className="py-3 px-3">Status Akhir</th>
                          <th className="py-3 px-3 text-right">Keputusan & Sertifikat</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(() => {
                          // Gabungkan peserta kelas periode aktif + riwayat multi-periode (misal Batch 0 Alumni) tanpa duplikasi
                          const mergedMap = new Map();
                          (data.registrations || [])
                            .filter((r) => Boolean(r.classId))
                            .forEach((r) => {
                              const key = `${r.userId}#${r.periodId}`;
                              mergedMap.set(key, {
                                rowKey: key,
                                id: r.userId,
                                userId: r.userId,
                                pesertaId: r.pesertaId,
                                periodId: r.periodId,
                                periodName: r.periodName,
                                name: r.name,
                                nim: r.nim,
                                classId: r.classId,
                                className: r.className,
                                statusKelulusan: r.statusKelulusan || 'aktif',
                                completionStatus: r.completionStatus || 'Aktif',
                                catatanKelulusan: r.catatanKelulusan || '',
                              });
                            });
                          students
                            .filter((s) => Boolean(s.classId))
                            .forEach((s) => {
                              const pId = s.id_periode || data.activePeriod?.id || 'prd-2026-b1';
                              const key = `${s.id}#${pId}`;
                              if (!mergedMap.has(key)) {
                                mergedMap.set(key, {
                                  rowKey: key,
                                  id: s.id,
                                  userId: s.id,
                                  pesertaId: s.id_peserta || '',
                                  periodId: pId,
                                  periodName:
                                    (data.periods || []).find((p) => p.id === pId)?.name ||
                                    data.activePeriod?.name ||
                                    '',
                                  name: s.name,
                                  nim: s.nim,
                                  classId: s.classId,
                                  className:
                                    data.classes.find((c) => c.id === s.classId)?.name || '',
                                  statusKelulusan: s.statusKelulusan || 'aktif',
                                  completionStatus: s.completionStatus || 'Aktif',
                                  catatanKelulusan: s.catatanKelulusan || '',
                                });
                              }
                            });

                          const filteredGradStudents = Array.from(mergedMap.values())
                            .filter(
                              (s) =>
                                kelulusanPeriodFilter === 'all' ||
                                s.periodId === kelulusanPeriodFilter
                            )
                            .filter(
                              (s) =>
                                kelulusanStatusFilter === 'all' ||
                                (s.statusKelulusan || 'aktif') === kelulusanStatusFilter
                            );
                          if (filteredGradStudents.length === 0) {
                            return (
                              <tr>
                                <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                                  Tidak ada peserta kelas pada periode atau status kelulusan yang dipilih.
                                </td>
                              </tr>
                            );
                          }
                          return filteredGradStudents.map((s) => {
                            const clsName =
                              s.className ||
                              data.classes.find((c) => c.id === s.classId)?.name ||
                              '-';
                            const att = data.attendance.filter(
                              (a) => a.studentId === s.userId && a.classId === s.classId
                            );
                            const hadir = att.filter((a) => a.status === 'Hadir').length;
                            return (
                              <tr key={s.rowKey} className="hover:bg-slate-50">
                                <td className="py-3.5 px-3">
                                  <div className="font-bold text-slate-900">{s.name}</div>
                                  <div className="text-slate-500">
                                    {s.nim} · {clsName}
                                  </div>
                                  <div className="text-[11px] text-[#15569d] font-medium">
                                    {s.periodName}
                                  </div>
                                </td>
                                <td className="py-3.5 px-3 font-semibold text-slate-700">
                                  {hadir} / {att.length} Hadir
                                </td>
                                <td className="py-3.5 px-3">
                                  <input
                                    type="text"
                                    placeholder="Catatan kelulusan..."
                                    value={
                                      kelulusanNotes[s.rowKey] !== undefined
                                        ? kelulusanNotes[s.rowKey]
                                        : s.catatanKelulusan || ''
                                    }
                                    onChange={(e) =>
                                      setKelulusanNotes({
                                        ...kelulusanNotes,
                                        [s.rowKey]: e.target.value,
                                      })
                                    }
                                    className="w-full max-w-xs px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                                  />
                                </td>
                                <td className="py-3.5 px-3">
                                  <StatusBadge
                                    status={s.statusKelulusan || 'aktif'}
                                    label={s.completionStatus || 'Aktif'}
                                  />
                                </td>
                                <td className="py-3.5 px-3 text-right space-x-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleSetGraduationStatus(s, 'lulus')}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                                  >
                                    Lulus
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSetGraduationStatus(s, 'tidak_lulus')
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold"
                                  >
                                    Tidak Lulus
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setInspectStudentCredId(s.userId)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold"
                                  >
                                    e-Sertifikat
                                  </button>
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 7. KOORDINATOR: MANAJEMEN USER & UBAH ROLE + LOG PERUBAHAN ROLE */}
              {activeTab === 'krd-users' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Form Tambah User */}
                    <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6">
                      <h2 className="text-base font-bold text-slate-900 mb-1">
                        Tambah Akun Pengguna Baru
                      </h2>
                      <p className="text-xs text-slate-500 mb-4">
                        Pilih salah satu dari 4 role final: Koordinator, Kaprodi, Mentor, atau Mahasiswa.
                      </p>
                      <form onSubmit={handleCreateUserByKoordinator} className="space-y-3">
                        <input
                          type="text"
                          required
                          placeholder="NIM / Kode Identitas *"
                          value={newUserForm.nim}
                          onChange={(e) =>
                            setNewUserForm({ ...newUserForm, nim: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Nama Lengkap *"
                          value={newUserForm.name}
                          onChange={(e) =>
                            setNewUserForm({ ...newUserForm, name: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                        <input
                          type="email"
                          required
                          placeholder="Email Kampus *"
                          value={newUserForm.email}
                          onChange={(e) =>
                            setNewUserForm({ ...newUserForm, email: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="No. Telepon"
                          value={newUserForm.phone}
                          onChange={(e) =>
                            setNewUserForm({ ...newUserForm, phone: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                        <select
                          value={newUserForm.role}
                          onChange={(e) =>
                            setNewUserForm({ ...newUserForm, role: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-semibold"
                        >
                          <option value="mahasiswa">Mahasiswa</option>
                          <option value="mentor">Mentor</option>
                          <option value="kaprodi">Kaprodi</option>
                          <option value="koordinator">Koordinator</option>
                        </select>
                        <button
                          type="submit"
                          className="w-full py-2.5 rounded-xl bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-bold"
                        >
                          + Tambah Pengguna
                        </button>
                      </form>
                    </div>

                    {/* Tabel Daftar User & Ubah Role */}
                    <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6">
                      <h2 className="text-base font-bold text-slate-900 mb-4">
                        Daftar Seluruh Pengguna & Hak Akses (RBAC 4 Role)
                      </h2>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500 uppercase">
                              <th className="py-2.5 px-3">Pengguna</th>
                              <th className="py-2.5 px-3">Status Akun</th>
                              <th className="py-2.5 px-3">Ubah Role</th>
                              <th className="py-2.5 px-3 text-right">Aktif/Nonaktif</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {data.users.map((u) => (
                              <tr key={u.id} className="hover:bg-slate-50">
                                <td className="py-3 px-3">
                                  <div className="font-bold text-slate-900">{u.name}</div>
                                  <div className="text-slate-500">
                                    {u.nim} · {u.email}
                                  </div>
                                </td>
                                <td className="py-3 px-3">
                                  <StatusBadge
                                    status={u.isActive === false ? 'nonaktif' : 'aktif'}
                                    label={u.isActive === false ? 'Nonaktif' : 'Aktif'}
                                  />
                                </td>
                                <td className="py-3 px-3">
                                  <select
                                    value={u.role}
                                    onChange={(e) => handleChangeUserRole(u, e.target.value)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                                  >
                                    <option value="koordinator">koordinator</option>
                                    <option value="kaprodi">kaprodi</option>
                                    <option value="mentor">mentor</option>
                                    <option value="mahasiswa">mahasiswa</option>
                                  </select>
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleUserActive(u)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold"
                                  >
                                    {u.isActive === false ? 'Aktifkan' : 'Nonaktifkan'}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Tabel Riwayat Log Perubahan Role (log_perubahan_role) */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6">
                    <h2 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
                      <History size={17} className="text-blue-800" />
                      Riwayat Audit Perubahan Role
                    </h2>
                    <p className="text-xs text-slate-500 mb-4">
                      Setiap perubahan hak akses pengguna tercatat otomatis beserta waktu dan aktor pengubahnya.
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 uppercase">
                            <th className="py-2.5 px-3">Waktu Perubahan</th>
                            <th className="py-2.5 px-3">Target Pengguna</th>
                            <th className="py-2.5 px-3">Role Lama → Role Baru</th>
                            <th className="py-2.5 px-3">Diubah Oleh</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(data.roleLogs || []).map((log) => (
                            <tr key={log.id}>
                              <td className="py-2.5 px-3 font-mono text-slate-500">
                                {log.changedAt}
                              </td>
                              <td className="py-2.5 px-3 font-bold text-slate-900">
                                {log.targetName} ({log.targetEmail})
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold">
                                  {log.oldRole}
                                </span>{' '}
                                →{' '}
                                <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-900 font-bold">
                                  {log.newRole}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-700">{log.changedBy}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ================================================================
              C. ROLE: KAPRODI (SELEKSI AKADEMIK & REKOMENDASI PRODI)
             ================================================================ */}
          {currentUser.role === 'kaprodi' && (
            <>
              {/* 1 & 2. KAPRODI: DATA PENDAFTAR PRODI & SELEKSI AKADEMIK */}
              {activeTab === 'kpd-pendaftar' && (
                <div className="space-y-6">
                  {/* Stat Cards Kaprodi */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200">
                      <div className="text-xs font-semibold text-slate-500">
                        Total Pendaftar Terverifikasi (Valid)
                      </div>
                      <div className="text-2xl font-bold text-slate-900 mt-1">
                        {kaprodiBaseStudents.length}
                      </div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-emerald-200">
                      <div className="text-xs font-semibold text-emerald-800">
                        Lolos Seleksi Akademik Prodi
                      </div>
                      <div className="text-2xl font-bold text-emerald-900 mt-1">
                        {
                          kaprodiBaseStudents.filter(
                            (s) => s.statusSeleksiProdi === 'lolos'
                          ).length
                        }
                      </div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-amber-200">
                      <div className="text-xs font-semibold text-amber-800">
                        Menunggu Keputusan Seleksi Kaprodi
                      </div>
                      <div className="text-2xl font-bold text-amber-900 mt-1">
                        {
                          kaprodiBaseStudents.filter(
                            (s) => s.statusSeleksiProdi === 'menunggu'
                          ).length
                        }
                      </div>
                    </div>
                  </div>

                  {/* Filter Angkatan, Dosen PA, Periode, Status Seleksi */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          Daftar Pendaftar Terverifikasi & Seleksi Akademik Kaprodi
                        </h2>
                        <p className="text-xs text-slate-500">
                          Kaprodi hanya menetapkan hasil seleksi akademik (<strong>Lolos</strong> / <strong>Tidak Lolos</strong>) dan tidak mengubah status verifikasi administrasi berkas.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('kpd-input')}
                        className="px-3.5 py-2 rounded-xl bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <UserPlus size={14} />
                        Input Calon Mahasiswa Prodi
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Filter Periode
                        </label>
                        <select
                          value={kpdPeriodFilter}
                          onChange={(e) => setKpdPeriodFilter(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        >
                          <option value="all">Semua Periode</option>
                          {(data.periods || []).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Filter Angkatan (NIM)
                        </label>
                        <select
                          value={kpdAngkatanFilter}
                          onChange={(e) => setKpdAngkatanFilter(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        >
                          <option value="all">Semua Angkatan</option>
                          {uniqueAngkatanList.map((angk) => (
                            <option key={angk} value={angk}>
                              Angkatan 20{angk} ({angk}xxxx)
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Filter Dosen PA
                        </label>
                        <select
                          value={kpdDosenFilter}
                          onChange={(e) => setKpdDosenFilter(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        >
                          <option value="all">Semua Dosen PA</option>
                          {uniqueDosenList.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Status Seleksi Kaprodi
                        </label>
                        <select
                          value={kpdStatusFilter}
                          onChange={(e) => setKpdStatusFilter(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        >
                          <option value="all">Semua Status</option>
                          <option value="menunggu">Menunggu Seleksi</option>
                          <option value="lolos">Lolos</option>
                          <option value="tidak_lolos">Tidak Lolos</option>
                        </select>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 uppercase">
                            <th className="py-3 px-3">Mahasiswa & Sumber</th>
                            <th className="py-3 px-3">Dosen PA</th>
                            <th className="py-3 px-3">Verifikasi Admin (Read-Only)</th>
                            <th className="py-3 px-3">Hasil Seleksi Prodi</th>
                            <th className="py-3 px-3 text-right">Keputusan Seleksi Akademik</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredKaprodiStudents.map((s) => (
                            <tr key={s.id} className="hover:bg-slate-50">
                              <td className="py-3.5 px-3">
                                <div className="font-bold text-slate-900 text-sm">
                                  {s.name}
                                </div>
                                <div className="text-slate-500 font-mono">
                                  NIM: {s.nim} ·{' '}
                                  <span className="font-sans">
                                    {s.sumberPendaftaran === 'diinput_kaprodi'
                                      ? 'Rekomendasi Prodi'
                                      : 'Pendaftaran Mandiri'}
                                  </span>
                                </div>
                              </td>
                              <td className="py-3.5 px-3 text-slate-700 font-medium">
                                {s.dosenPa}
                              </td>
                              <td className="py-3.5 px-3">
                                {/* READ-ONLY BADGE: Kaprodi tidak memiliki dropdown ubah verifikasi admin */}
                                <StatusBadge
                                  status={s.statusVerifAdmin}
                                  label={s.verificationStatus}
                                />
                              </td>
                              <td className="py-3.5 px-3">
                                <StatusBadge
                                  status={s.statusSeleksiProdi}
                                  label={s.selectionStatus || 'Menunggu'}
                                />
                                {s.catatanSeleksiProdi && (
                                  <div className="text-[11px] text-slate-500 mt-1 max-w-xs truncate">
                                    {s.catatanSeleksiProdi}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-3 text-right space-x-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSeleksiModalStudentId(s.id);
                                    setSeleksiNoteInput(
                                      s.catatanSeleksiProdi ||
                                        'Memenuhi kualifikasi akademik Program Studi untuk mengikuti OCEP.'
                                    );
                                  }}
                                  className="px-3.5 py-2 rounded-xl bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-bold inline-flex items-center gap-1.5"
                                >
                                  <GraduationCap size={14} />
                                  Seleksi Akademik
                                </button>
                              </td>
                            </tr>
                          ))}
                          {filteredKaprodiStudents.length === 0 && (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                                Tidak ada pendaftar terverifikasi yang sesuai dengan filter Kaprodi.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. KAPRODI: INPUT CALON MAHASISWA MANUAL (sumber_pendaftaran = 'diinput_kaprodi') */}
              {activeTab === 'kpd-input' && (
                <div className="max-w-2xl bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Input Calon Mahasiswa Rekomendasi Program Studi
                    </h2>
                    <p className="text-xs text-slate-500">
                      Tambahkan mahasiswa rekomendasi Program Studi ke antrean verifikasi Koordinator.
                    </p>
                  </div>

                  <form onSubmit={handleAddCandidateByKaprodi} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          NIM Mahasiswa *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="2311500xxx"
                          value={kpdCandidateForm.nim}
                          onChange={(e) =>
                            setKpdCandidateForm({
                              ...kpdCandidateForm,
                              nim: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Lengkap *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Nama mahasiswa rekomendasi"
                          value={kpdCandidateForm.name}
                          onChange={(e) =>
                            setKpdCandidateForm({
                              ...kpdCandidateForm,
                              name: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Email Kampus *
                        </label>
                        <input
                          type="email"
                          required
                          placeholder="nim@student.budiluhur.ac.id"
                          value={kpdCandidateForm.email}
                          onChange={(e) =>
                            setKpdCandidateForm({
                              ...kpdCandidateForm,
                              email: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          No. Telepon / WhatsApp
                        </label>
                        <input
                          type="text"
                          placeholder="0812xxxxxxxx"
                          value={kpdCandidateForm.phone}
                          onChange={(e) =>
                            setKpdCandidateForm({
                              ...kpdCandidateForm,
                              phone: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Dosen Penasihat Akademik (PA) *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Nama Dosen PA"
                          value={kpdCandidateForm.dosenPa}
                          onChange={(e) =>
                            setKpdCandidateForm({
                              ...kpdCandidateForm,
                              dosenPa: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Rekomendasi Seleksi Awal Kaprodi
                        </label>
                        <select
                          value={kpdCandidateForm.selectionStatus}
                          onChange={(e) =>
                            setKpdCandidateForm({
                              ...kpdCandidateForm,
                              selectionStatus: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white font-semibold"
                        >
                          <option value="Lolos">Langsung Tetapkan Lolos</option>
                          <option value="Menunggu">Menunggu</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Catatan Rekomendasi Kaprodi
                      </label>
                      <textarea
                        rows={2}
                        value={kpdCandidateForm.note}
                        onChange={(e) =>
                          setKpdCandidateForm({
                            ...kpdCandidateForm,
                            note: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-bold inline-flex items-center gap-2"
                    >
                      <UserPlus size={15} />
                      Simpan Calon Mahasiswa Rekomendasi Prodi
                    </button>
                  </form>
                </div>
              )}
            </>
          )}

          {/* ================================================================
              D. ROLE: MENTOR / PENGAJAR
             ================================================================ */}
          {currentUser.role === 'mentor' && (
            <>
              {/* 1. MENTOR: DASHBOARD KELAS TUGAS */}
              {activeTab === 'mtr-dashboard' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {mentorAssignedClasses.map((cls) => {
                      const classStudents = students.filter((s) => s.classId === cls.id);
                      const classGroups = (data.groups || []).filter(
                        (g) => g.classId === cls.id
                      );
                      return (
                        <div
                          key={cls.id}
                          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-900 border border-blue-200">
                                Kelas Tugas Mentor
                              </span>
                              <h3 className="text-base font-bold text-slate-900 mt-1.5">
                                {cls.name}
                              </h3>
                              <p className="text-xs text-slate-500">{cls.schedule}</p>
                            </div>
                            <a
                              href={cls.zoomLink}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-1.5 rounded-xl bg-[#15569d] text-white text-xs font-bold inline-flex items-center gap-1"
                            >
                              <Video size={13} />
                              Zoom Kelas
                            </a>
                          </div>

                          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                            <div>
                              <span className="text-slate-500 block">Peserta Terplot</span>
                              <strong className="text-sm text-slate-900">
                                {classStudents.length} / {cls.quota} Mahasiswa
                              </strong>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Kelompok Diskusi</span>
                              <strong className="text-sm text-slate-900">
                                {classGroups.length} Kelompok Kecil
                              </strong>
                            </div>
                          </div>

                          <div>
                            <div className="text-xs font-bold text-slate-700 mb-2">
                              Daftar Peserta di Kelas Ini:
                            </div>
                            <div className="space-y-1.5">
                              {classStudents.map((s) => {
                                const grp = data.groups.find((g) => g.id === s.groupId);
                                return (
                                  <div
                                    key={s.id}
                                    className="px-3 py-2 rounded-lg border border-slate-200 flex items-center justify-between text-xs"
                                  >
                                    <div>
                                      <span className="font-bold text-slate-900">
                                        {s.name}
                                      </span>{' '}
                                      <span className="text-slate-500 font-mono">
                                        ({s.nim})
                                      </span>
                                    </div>
                                    <span className="text-[11px] font-semibold text-blue-800">
                                      {grp?.name || 'Belum ada kelompok'}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 2. MENTOR: MANAJEMEN KELOMPOK DISKUSI (kelompok_diskusi) */}
              {activeTab === 'mtr-kelompok' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Form Buat Kelompok Kecil */}
                  <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <h2 className="text-base font-bold text-slate-900">
                      Buat Kelompok Diskusi Kecil (Breakout)
                    </h2>
                    <form onSubmit={handleCreateGroupByMentor} className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Pilih Kelas
                        </label>
                        <select
                          value={newGroupForm.classId}
                          onChange={(e) =>
                            setNewGroupForm({ ...newGroupForm, classId: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        >
                          {mentorAssignedClasses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Kelompok *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Contoh: Kelompok 4 - Kyoto-Bandung Circle"
                          value={newGroupForm.name}
                          onChange={(e) =>
                            setNewGroupForm({ ...newGroupForm, name: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Kuota Kelompok
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={newGroupForm.quota}
                            onChange={(e) =>
                              setNewGroupForm({ ...newGroupForm, quota: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Fasilitator
                          </label>
                          <input
                            type="text"
                            placeholder="Haruto & Raka"
                            value={newGroupForm.facilitator}
                            onChange={(e) =>
                              setNewGroupForm({
                                ...newGroupForm,
                                facilitator: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Topik Diskusi
                        </label>
                        <input
                          type="text"
                          placeholder="Contoh: Pop Culture & Campus Life"
                          value={newGroupForm.topic}
                          onChange={(e) =>
                            setNewGroupForm({ ...newGroupForm, topic: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Link Grup WhatsApp Kelompok
                        </label>
                        <input
                          type="url"
                          value={newGroupForm.waLink}
                          onChange={(e) =>
                            setNewGroupForm({ ...newGroupForm, waLink: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-bold"
                      >
                        + Buat Kelompok Diskusi
                      </button>
                    </form>
                  </div>

                  {/* Daftar Kelompok & Penempatan Anggota */}
                  <div className="lg:col-span-7 space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                      <h2 className="text-base font-bold text-slate-900">
                        Pembagian Peserta Kelas ke Sub-Kelompok Diskusi
                      </h2>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500 uppercase">
                              <th className="py-2.5 px-3">Mahasiswa</th>
                              <th className="py-2.5 px-3">Kelas</th>
                              <th className="py-2.5 px-3 text-right">Pilih Kelompok Diskusi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {students
                              .filter(
                                (s) =>
                                  Boolean(s.classId) &&
                                  mentorAssignedClasses.some((c) => c.id === s.classId)
                              )
                              .map((s) => {
                                const cls = data.classes.find((c) => c.id === s.classId);
                                const availableGroups = (data.groups || []).filter(
                                  (g) => g.classId === s.classId
                                );
                                return (
                                  <tr key={s.id} className="hover:bg-slate-50">
                                    <td className="py-3 px-3">
                                      <div className="font-bold text-slate-900">{s.name}</div>
                                      <div className="text-slate-500 font-mono">{s.nim}</div>
                                    </td>
                                    <td className="py-3 px-3 text-slate-700">{cls?.name}</td>
                                    <td className="py-3 px-3 text-right">
                                      <select
                                        value={s.groupId || ''}
                                        onChange={(e) =>
                                          handleAssignStudentToGroup(s.id, e.target.value)
                                        }
                                        className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                                      >
                                        <option value="">-- Belum Masuk Kelompok --</option>
                                        {availableGroups.map((g) => {
                                          const cnt = students.filter(
                                            (st) => st.groupId === g.id
                                          ).length;
                                          return (
                                            <option key={g.id} value={g.id}>
                                              {g.name} ({cnt}/{g.quota || 10})
                                            </option>
                                          );
                                        })}
                                      </select>
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {(data.groups || [])
                        .filter((grp) =>
                          mentorAssignedClasses.some((c) => c.id === grp.classId)
                        )
                        .map((grp) => {
                          const members = students.filter((s) => s.groupId === grp.id);
                          return (
                            <div
                              key={grp.id}
                              className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#0d3b6c]">
                                  {grp.name}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] font-semibold text-slate-500">
                                    {members.length}/{grp.quota || 10} anggota
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteGroupByMentor(grp)}
                                    className="p-1 rounded-lg text-rose-600 hover:bg-rose-50"
                                    title="Hapus Kelompok"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>
                              <div className="text-xs text-slate-600">
                                Topik: <strong>{grp.topic}</strong>
                              </div>
                              {grp.waLink && (
                                <a
                                  href={grp.waLink}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                                >
                                  <ExternalLink size={12} />
                                  Link Grup WhatsApp
                                </a>
                              )}
                              <div className="pt-2 border-t border-slate-100 space-y-1">
                                {members.length === 0 ? (
                                  <div className="text-[11px] text-slate-400 italic">
                                    Belum ada anggota di kelompok ini.
                                  </div>
                                ) : (
                                  members.map((m) => (
                                    <div key={m.id} className="text-xs text-slate-800">
                                      • {m.name} ({m.nim})
                                    </div>
                                  ))
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              )}

              {/* 3. MENTOR: PERTEMUAN & ABSENSI MAHASISWA (INTERAKTIF + EXCEL .XLSX) */}
              {activeTab === 'mtr-absensi' && (
                <div className="space-y-6">
                  {/* Form Tambah Pertemuan ke-N */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6">
                    <h2 className="text-base font-bold text-slate-900 mb-1">
                      Tambah Sesi Pertemuan Kelas
                    </h2>
                    <p className="text-xs text-slate-500 mb-4">
                      Buat sesi Pertemuan ke-N beserta topik bahasan dan link Zoom sesi untuk mengisi daftar hadir peserta.
                    </p>
                    <form
                      onSubmit={handleCreateSessionByMentor}
                      className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
                    >
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Kelas
                        </label>
                        <select
                          value={newSessionForm.classId}
                          onChange={(e) =>
                            setNewSessionForm({
                              ...newSessionForm,
                              classId: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        >
                          {mentorAssignedClasses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Pertemuan Ke-
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={newSessionForm.sessionNumber}
                          onChange={(e) =>
                            setNewSessionForm({
                              ...newSessionForm,
                              sessionNumber: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Topik / Judul Pertemuan *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Contoh: Pertemuan 3: Japanese & Indonesian Etiquette"
                          value={newSessionForm.title}
                          onChange={(e) =>
                            setNewSessionForm({
                              ...newSessionForm,
                              title: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                      </div>
                      <button
                        type="submit"
                        className="py-2 px-4 rounded-xl bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-bold"
                      >
                        + Buat Pertemuan
                      </button>
                    </form>
                  </div>

                  {/* Checklist Absensi Interaktif + Export/Import Excel (.xlsx) */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          Checklist Presensi Mahasiswa & Import/Export Excel (.xlsx)
                        </h2>
                        <p className="text-xs text-slate-500">
                          Klik tombol cepat (<strong>Hadir</strong>, <strong>Izin</strong>, <strong>Sakit</strong>, <strong>Alpa</strong>) atau gunakan tombol Export/Import Excel (<code>.xlsx</code>).
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleExportAttendanceXlsx}
                          className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition"
                        >
                          <FileSpreadsheet size={15} />
                          Export Absensi (.xlsx)
                        </button>

                        <label className="px-3.5 py-2 rounded-xl bg-[#15569d] hover:bg-[#0d3b6c] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition">
                          <Upload size={15} />
                          <span>Import Absensi (.xlsx)</span>
                          <input
                            type="file"
                            accept=".xlsx"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleImportAttendanceXlsx(file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    {/* Filter Kelas, Sesi Pertemuan, dan Tanggal */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Filter Kelas
                        </label>
                        <select
                          value={mentorClassFilter}
                          onChange={(e) => setMentorClassFilter(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                        >
                          <option value="all">Semua Kelas Tugas Saya</option>
                          {mentorAssignedClasses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Pilih Sesi Pertemuan
                        </label>
                        <select
                          value={attendanceSession}
                          onChange={(e) => setAttendanceSession(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                        >
                          {Array.from(
                            new Set([
                              'Pertemuan 1',
                              'Pertemuan 2',
                              'Pertemuan 3',
                              'Pertemuan 4',
                              ...(data.sessions || []).map((s) => s.sessionLabel),
                            ])
                          ).map((sessLabel) => (
                            <option key={sessLabel} value={sessLabel}>
                              {sessLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Tanggal Sesi
                        </label>
                        <input
                          type="date"
                          value={attendanceDate}
                          onChange={(e) => setAttendanceDate(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 uppercase">
                            <th className="py-3 px-3">Mahasiswa & Kelompok</th>
                            <th className="py-3 px-3">Status Saat Ini</th>
                            <th className="py-3 px-3">Catatan Evaluasi Speaking</th>
                            <th className="py-3 px-3 text-right">Pilihan Cepat Presensi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {students
                            .filter(
                              (s) =>
                                Boolean(s.classId) &&
                                mentorAssignedClasses.some((c) => c.id === s.classId) &&
                                (mentorClassFilter === 'all' ||
                                  s.classId === mentorClassFilter)
                            )
                            .map((s) => {
                              const grp = data.groups.find((g) => g.id === s.groupId);
                              const rec = data.attendance.find(
                                (a) =>
                                  a.studentId === s.id &&
                                  a.session === attendanceSession
                              );
                              const curStatus = rec?.status || 'Belum Diisi';
                              return (
                                <tr key={s.id} className="hover:bg-slate-50">
                                  <td className="py-3.5 px-3">
                                    <div className="font-bold text-slate-900">{s.name}</div>
                                    <div className="text-slate-500">
                                      {s.nim} · {grp?.name || 'Belum ada kelompok'}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-3">
                                    <StatusBadge status={curStatus} label={curStatus} />
                                  </td>
                                  <td className="py-3.5 px-3">
                                    <input
                                      type="text"
                                      placeholder="Catatan keaktifan speaking..."
                                      value={
                                        attendanceNotes[s.id] !== undefined
                                          ? attendanceNotes[s.id]
                                          : rec?.note || ''
                                      }
                                      onChange={(e) =>
                                        setAttendanceNotes({
                                          ...attendanceNotes,
                                          [s.id]: e.target.value,
                                        })
                                      }
                                      className="w-full max-w-xs px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                                    />
                                  </td>
                                  <td className="py-3.5 px-3 text-right space-x-1">
                                    {['Hadir', 'Izin', 'Sakit', 'Alpa'].map((st) => {
                                      const active = curStatus === st;
                                      return (
                                        <button
                                          key={st}
                                          type="button"
                                          onClick={() => handleMarkAttendance(s, st)}
                                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                                            active
                                              ? st === 'Hadir'
                                                ? 'bg-emerald-600 text-white'
                                                : st === 'Alpa'
                                                ? 'bg-rose-600 text-white'
                                                : 'bg-orange-500 text-white'
                                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                          }`}
                                        >
                                          {st}
                                        </button>
                                      );
                                    })}
                                  </td>
                                </tr>
                              );
                            })}
                          {students.filter(
                            (s) =>
                              Boolean(s.classId) &&
                              (mentorClassFilter === 'all' || s.classId === mentorClassFilter)
                          ).length === 0 && (
                            <tr>
                              <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                                Belum ada peserta yang ditempatkan di kelas yang dipilih.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Modal Pratinjau Dokumen */}
      {verifyModalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                  Verifikasi Administrasi Pendaftaran (Koordinator)
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  {verifyModalStudent.name} ({verifyModalStudent.nim})
                </h3>
                <p className="text-xs text-slate-500">
                  No. Registrasi: {getStudentRegNumber(verifyModalStudent)} · Dosen PA:{' '}
                  {verifyModalStudent.dosenPa}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVerifyModalStudentId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { key: 'ktm', label: 'File KTM' },
                { key: 'jadwal', label: 'File Jadwal Kuliah' },
                { key: 'komitmen', label: 'Surat Komitmen' },
              ].map((docItem) => {
                const d = verifyModalStudent.documents?.[docItem.key];
                return (
                  <div
                    key={docItem.key}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-800">{docItem.label}</div>
                      <div className="text-[11px] text-slate-600 break-all mt-0.5">
                        {d?.name || 'Belum diunggah'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc({
                          type: docItem.key,
                          title: `${docItem.label} - ${verifyModalStudent.name}`,
                          fileName: d?.name,
                          fileUrl: d?.url,
                          statement: d?.statement,
                          student: verifyModalStudent,
                        })
                      }
                      className="py-1.5 px-2.5 rounded-lg bg-white border border-slate-300 hover:bg-blue-50 text-xs font-semibold text-blue-900 inline-flex items-center justify-center gap-1"
                    >
                      <Eye size={13} />
                      Pratinjau Dokumen
                    </button>
                  </div>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan Verifikasi Koordinator (Wajib diisi jika meminta Revisi atau Menolak)
              </label>
              <textarea
                rows={3}
                value={verifyNoteInput}
                onChange={(e) => setVerifyNoteInput(e.target.value)}
                placeholder="Contoh: Berkas lengkap dan valid / Mohon unggah ulang Surat Komitmen yang sudah ditandatangani..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() =>
                  handleVerifyStudentAction(
                    verifyModalStudent.id,
                    'ditolak',
                    verifyNoteInput
                  )
                }
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Tolak Pendaftaran
              </button>
              <button
                type="button"
                onClick={() =>
                  handleVerifyStudentAction(
                    verifyModalStudent.id,
                    'revisi',
                    verifyNoteInput
                  )
                }
                className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold"
              >
                Minta Revisi Berkas
              </button>
              <button
                type="button"
                onClick={() =>
                  handleVerifyStudentAction(
                    verifyModalStudent.id,
                    'valid',
                    verifyNoteInput || 'Seluruh berkas administrasi lengkap dan valid.'
                  )
                }
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Check size={15} />
                Tetapkan Valid (Terverifikasi)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL SELEKSI AKADEMIK (KAPRODI)
         ==================================================================== */}
      {seleksiModalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                  Keputusan Seleksi Akademik (Kaprodi)
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  {seleksiModalStudent.name} ({seleksiModalStudent.nim})
                </h3>
                <p className="text-xs text-slate-500">
                  Dosen PA: {seleksiModalStudent.dosenPa} · Status Berkas Admin:{' '}
                  <strong>{seleksiModalStudent.verificationStatus}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSeleksiModalStudentId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan Pertimbangan Akademik Kaprodi (catatan_seleksi_prodi)
              </label>
              <textarea
                rows={3}
                value={seleksiNoteInput}
                onChange={(e) => setSeleksiNoteInput(e.target.value)}
                placeholder="Tuliskan catatan rekomendasi akademik prodi..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() =>
                  handleSetSelectionByKaprodi(
                    seleksiModalStudent.id,
                    'tidak_lolos',
                    seleksiNoteInput
                  )
                }
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Tetapkan Tidak Lolos
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSetSelectionByKaprodi(
                    seleksiModalStudent.id,
                    'lolos',
                    seleksiNoteInput
                  )
                }
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Check size={15} />
                Tetapkan Lolos Seleksi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL BUKTI PENDAFTARAN & E-SERTIFIKAT (KOORDINATOR)
         ==================================================================== */}
      {inspectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-4xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                Pratinjau Bukti Pendaftaran & e-Sertifikat Kelulusan — {inspectedStudent.name}
              </h3>
              <button
                type="button"
                onClick={() => setInspectStudentCredId(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <CredentialsView
              student={inspectedStudent}
              classes={data.classes}
              groups={data.groups}
              attendance={data.attendance}
              viewerRole={currentUser.role}
              onNotify={showToast}
            />
          </div>
        </div>
      )}

      {/* Modal Pratinjau Dokumen */}
      <DocumentPreviewModal
        doc={previewDoc}
        onClose={() => setPreviewDoc(null)}
        onDownload={(fileName, content, fileUrl) => {
          if (fileUrl) {
            const a = document.createElement('a');
            a.href = fileUrl;
            a.download = fileName || 'Dokumen_OCEP';
            a.click();
          } else {
            const blob = new Blob(
              [
                `DOKUMEN RESMI PORTAL SIAKAD OCEP\nNama File: ${
                  fileName || 'Dokumen_OCEP.pdf'
                }\n\n${content || 'Terverifikasi oleh Sistem SIAKAD OCEP Universitas Budi Luhur.'}`,
              ],
              { type: 'text/plain;charset=utf-8' }
            );
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName || 'Dokumen_OCEP.txt';
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }
          showToast(`Berkas "${fileName || 'Dokumen'}" berhasil diunduh!`);
        }}
      />

      {/* Modal Konfirmasi Umum */}
      <ConfirmModal
        modal={confirmModal}
        onClose={() => setConfirmModal(null)}
      />
    </div>
  );
}
