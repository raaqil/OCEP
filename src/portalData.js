export const STORAGE_KEY = 'ocep_portal_data_v4';
export const SESSION_KEY = 'ocep_portal_session_v4';

export const ROLE_LABELS = {
  mahasiswa: 'Mahasiswa',
  mentor: 'Mentor / Pengajar',
  kaprodi: 'Kaprodi',
  koordinator: 'Koordinator',
};

export const INITIAL_PORTAL_DATA = {
  activePeriod: {
    id: 'prd-2026-b1',
    name: 'Batch 1 - Semester Ganjil 2026/2027 (UBL x Japan)',
    openRegDate: '2026-10-01',
    closeRegDate: '2026-10-31',
    startDate: '2026-11-01',
    endDate: '2026-12-20',
    status: 'berjalan',
  },
  periods: [
    {
      id: 'prd-2025-b0',
      name: 'Batch 0 - Semester Genap 2025/2026 (Arsip Alumni)',
      openRegDate: '2026-02-01',
      closeRegDate: '2026-02-28',
      startDate: '2026-03-07',
      endDate: '2026-05-15',
      status: 'selesai',
      createdBy: 'u-koord-1',
    },
    {
      id: 'prd-2026-b1',
      name: 'Batch 1 - Semester Ganjil 2026/2027 (UBL x Japan)',
      openRegDate: '2026-10-01',
      closeRegDate: '2026-10-31',
      startDate: '2026-11-01',
      endDate: '2026-12-20',
      status: 'berjalan',
      createdBy: 'u-koord-1',
    },
    {
      id: 'prd-2027-b2',
      name: 'Batch 2 - Semester Genap 2026/2027 (Pendaftaran Dibuka)',
      openRegDate: '2027-02-01',
      closeRegDate: '2027-02-28',
      startDate: '2027-03-07',
      endDate: '2027-05-02',
      status: 'pendaftaran',
      createdBy: 'u-koord-1',
    },
  ],
  registrations: [
    {
      id: 'reg-b0-mhs-1',
      userId: 'u-mhs-1',
      periodId: 'prd-2025-b0',
      periodName: 'Batch 0 - Semester Genap 2025/2026 (Arsip Alumni)',
      periodStatus: 'selesai',
      regNumber: 'OCEP/2025/B0/0142',
      nim: '2211500142',
      name: 'Raka Pratama Putra',
      email: '2211500142@student.budiluhur.ac.id',
      phone: '081288994411',
      dosenPa: 'Dr. Ir. Hendra Wijaya, M.Kom.',
      statusPengajuan: 'diajukan',
      sumberPendaftaran: 'mandiri',
      statusVerifAdmin: 'valid',
      verificationStatus: 'Terverifikasi',
      catatanVerifAdmin: 'Berkas Batch 0 lengkap dan valid.',
      statusSeleksiProdi: 'lolos',
      selectionStatus: 'Lolos',
      catatanSeleksiProdi: 'Lolos seleksi akademik Batch 0.',
      registeredAt: '2026-02-18',
      pesertaId: 'pst-0-1',
      classId: 'cls-0',
      className: 'Batch 0 - Fuji Alumni Class (Selesai)',
      groupId: '',
      statusKelulusan: 'lulus',
      completionStatus: 'Lulus',
      catatanKelulusan: 'Alumni Batch 0 dengan predikat sangat aktif dan kehadiran 100%.',
      disetujuiPada: '2026-05-20 16:00:00',
    },
  ],
  users: [
    {
      id: 'u-mhs-1',
      id_pendaftaran: 'reg-mhs-1',
      id_periode: 'prd-2026-b1',
      id_peserta: 'pst-1',
      nim: '2211500142',
      name: 'Raka Pratama Putra',
      email: '2211500142@student.budiluhur.ac.id',
      phone: '081288994411',
      dosenPa: 'Dr. Ir. Hendra Wijaya, M.Kom.',
      role: 'mahasiswa',
      password: 'password123',
      regNumber: 'OCEP/2026/B1/0142',
      registeredAt: '2026-10-10',
      statusPengajuan: 'diajukan',
      sumberPendaftaran: 'mandiri',
      statusVerifAdmin: 'valid',
      verificationStatus: 'Terverifikasi',
      catatanVerifAdmin: 'Berkas KTM, KRS, dan Surat Komitmen lengkap dan sesuai.',
      statusSeleksiProdi: 'lolos',
      selectionStatus: 'Lolos',
      catatanSeleksiProdi: 'Direkomendasikan lolos seleksi akademik prodi.',
      statusKelulusan: 'aktif',
      completionStatus: 'Aktif',
      catatanKelulusan: '',
      classId: 'cls-1',
      groupId: 'grp-1',
      documents: {
        ktm: { name: 'KTM_2211500142_Raka.pdf', url: './api/file.php?folder=ktm&file=KTM_2211500142_Raka.pdf&owner=u-mhs-1', uploadedAt: '2026-10-10', size: '420 KB' },
        jadwal: { name: 'Jadwal_Kuliah_Ganjil_Raka.pdf', url: './api/file.php?folder=jadwal&file=Jadwal_Kuliah_Ganjil_Raka.pdf&owner=u-mhs-1', uploadedAt: '2026-10-10', size: '310 KB' },
        komitmen: {
          name: 'Surat_Komitmen_OCEP_Raka_Signed.pdf',
          url: './api/file.php?folder=komitmen&file=Surat_Komitmen_OCEP_Raka_Signed.pdf&owner=u-mhs-1',
          uploadedAt: '2026-10-11',
          size: '512 KB',
          statement:
            'Saya berkomitmen mengikuti seluruh rangkaian kegiatan pertukaran budaya dan bahasa Inggris OCEP hingga selesai dengan penuh tanggung jawab.',
        },
      },
    },
    {
      id: 'u-mhs-2',
      id_pendaftaran: 'reg-mhs-2',
      id_periode: 'prd-2026-b1',
      id_peserta: 'pst-2',
      nim: '2211500218',
      name: 'Nadia Ayu Lestari',
      email: '2211500218@student.budiluhur.ac.id',
      phone: '081377662290',
      dosenPa: 'Rina Puspitasari, S.Kom., M.T.I.',
      role: 'mahasiswa',
      password: 'password123',
      regNumber: 'OCEP/2026/B1/0218',
      registeredAt: '2026-10-09',
      statusPengajuan: 'diajukan',
      sumberPendaftaran: 'mandiri',
      statusVerifAdmin: 'valid',
      verificationStatus: 'Terverifikasi',
      catatanVerifAdmin: 'Seluruh dokumen administrasi valid.',
      statusSeleksiProdi: 'lolos',
      selectionStatus: 'Lolos',
      catatanSeleksiProdi: 'IPK dan jadwal mendukung penuh kegiatan OCEP.',
      statusKelulusan: 'lulus',
      completionStatus: 'Lulus',
      catatanKelulusan: 'Memenuhi 100% kehadiran dan aktif dalam proyek pertukaran budaya.',
      classId: 'cls-1',
      groupId: 'grp-2',
      documents: {
        ktm: { name: 'KTM_2211500218_Nadia.jpg', url: './api/file.php?folder=ktm&file=KTM_2211500218_Nadia.jpg&owner=u-mhs-2', uploadedAt: '2026-10-09', size: '680 KB' },
        jadwal: { name: 'KRS_Jadwal_Nadia.pdf', url: './api/file.php?folder=jadwal&file=KRS_Jadwal_Nadia.pdf&owner=u-mhs-2', uploadedAt: '2026-10-09', size: '295 KB' },
        komitmen: {
          name: 'Komitmen_Nadia_Ayu.pdf',
          url: './api/file.php?folder=komitmen&file=Komitmen_Nadia_Ayu.pdf&owner=u-mhs-2',
          uploadedAt: '2026-10-09',
          size: '490 KB',
          statement:
            'Saya bersedia hadir tepat waktu dan berpartisipasi aktif dalam sesi diskusi OCEP Indonesia-Jepang.',
        },
      },
    },
    {
      id: 'u-mhs-3',
      id_pendaftaran: 'reg-mhs-3',
      id_periode: 'prd-2026-b1',
      id_peserta: null,
      nim: '2311500089',
      name: 'Dimas Aditya Saputra',
      email: '2311500089@student.budiluhur.ac.id',
      phone: '085711223344',
      dosenPa: 'Budi Santoso, S.T., M.Kom.',
      role: 'mahasiswa',
      password: 'password123',
      regNumber: 'OCEP/2026/B1/0089',
      registeredAt: '2026-10-25',
      statusPengajuan: 'diajukan',
      sumberPendaftaran: 'mandiri',
      statusVerifAdmin: 'menunggu',
      verificationStatus: 'Menunggu Verifikasi',
      catatanVerifAdmin: '',
      statusSeleksiProdi: 'menunggu',
      selectionStatus: 'Menunggu',
      catatanSeleksiProdi: '',
      statusKelulusan: 'aktif',
      completionStatus: 'Aktif',
      catatanKelulusan: '',
      classId: '',
      groupId: '',
      documents: {
        ktm: { name: 'KTM_Dimas_2311500089.pdf', url: './api/file.php?folder=ktm&file=KTM_Dimas_2311500089.pdf&owner=u-mhs-3', uploadedAt: '2026-10-25', size: '390 KB' },
        jadwal: { name: 'Jadwal_Kuliah_Dimas.pdf', url: './api/file.php?folder=jadwal&file=Jadwal_Kuliah_Dimas.pdf&owner=u-mhs-3', uploadedAt: '2026-10-25', size: '275 KB' },
        komitmen: {
          name: 'Surat_Komitmen_Dimas.pdf',
          url: './api/file.php?folder=komitmen&file=Surat_Komitmen_Dimas.pdf&owner=u-mhs-3',
          uploadedAt: '2026-10-25',
          size: '445 KB',
          statement:
            'Saya berkomitmen mengikuti seluruh sesi OCEP dan menjaga nama baik Universitas Budi Luhur.',
        },
      },
    },
    {
      id: 'u-mhs-4',
      id_pendaftaran: 'reg-mhs-4',
      id_periode: 'prd-2026-b1',
      id_peserta: 'pst-4',
      nim: '2311500304',
      name: 'Siti Sarah Azzahra',
      email: '2311500304@student.budiluhur.ac.id',
      phone: '082199887766',
      dosenPa: 'Dr. Ir. Hendra Wijaya, M.Kom.',
      role: 'mahasiswa',
      password: 'password123',
      regNumber: 'OCEP/2026/B1/0304',
      registeredAt: '2026-10-12',
      statusPengajuan: 'diajukan',
      sumberPendaftaran: 'diinput_kaprodi',
      statusVerifAdmin: 'valid',
      verificationStatus: 'Terverifikasi',
      catatanVerifAdmin: 'Berkas tervalidasi oleh Koordinator.',
      statusSeleksiProdi: 'lolos',
      selectionStatus: 'Lolos',
      catatanSeleksiProdi: 'Mahasiswa rekomendasi unggulan Program Studi.',
      statusKelulusan: 'lulus',
      completionStatus: 'Lulus',
      catatanKelulusan: 'Menyelesaikan presentasi akhir kolaborasi bilateral dengan sangat baik.',
      classId: 'cls-2',
      groupId: 'grp-3',
      documents: {
        ktm: { name: 'KTM_SitiSarah.pdf', url: './api/file.php?folder=ktm&file=KTM_SitiSarah.pdf&owner=u-mhs-4', uploadedAt: '2026-10-12', size: '410 KB' },
        jadwal: { name: 'Jadwal_SitiSarah.pdf', url: './api/file.php?folder=jadwal&file=Jadwal_SitiSarah.pdf&owner=u-mhs-4', uploadedAt: '2026-10-12', size: '330 KB' },
        komitmen: {
          name: 'Surat_Komitmen_SitiSarah.pdf',
          url: './api/file.php?folder=komitmen&file=Surat_Komitmen_SitiSarah.pdf&owner=u-mhs-4',
          uploadedAt: '2026-10-12',
          size: '500 KB',
          statement:
            'Saya berkomitmen penuh dalam kegiatan pertukaran budaya dan kolaborasi bahasa Inggris OCEP.',
        },
      },
    },
    {
      id: 'u-mhs-5',
      id_pendaftaran: 'reg-mhs-5',
      id_periode: 'prd-2026-b1',
      id_peserta: null,
      nim: '2311500412',
      name: 'Bagas Prakoso',
      email: '2311500412@student.budiluhur.ac.id',
      phone: '081299881122',
      dosenPa: 'Dr. Ir. Hendra Wijaya, M.Kom.',
      role: 'mahasiswa',
      isActive: true,
      password: 'password123',
      regNumber: 'OCEP/2026/B1/0412',
      registeredAt: '2026-10-19',
      statusPengajuan: 'diajukan',
      sumberPendaftaran: 'mandiri',
      statusVerifAdmin: 'valid',
      verificationStatus: 'Terverifikasi',
      catatanVerifAdmin: 'Dokumen KTM, KRS, dan Surat Komitmen sudah lengkap dan valid.',
      statusSeleksiProdi: 'menunggu',
      selectionStatus: 'Menunggu',
      catatanSeleksiProdi: '',
      statusKelulusan: 'aktif',
      completionStatus: 'Aktif',
      catatanKelulusan: '',
      classId: '',
      groupId: '',
      documents: {
        ktm: { name: 'KTM_Bagas_2311500412.pdf', url: './api/file.php?folder=ktm&file=KTM_Bagas_2311500412.pdf&owner=u-mhs-5', uploadedAt: '2026-10-19', size: '405 KB' },
        jadwal: { name: 'Jadwal_Kuliah_Bagas.pdf', url: './api/file.php?folder=jadwal&file=Jadwal_Kuliah_Bagas.pdf&owner=u-mhs-5', uploadedAt: '2026-10-19', size: '290 KB' },
        komitmen: {
          name: 'Surat_Komitmen_Bagas_Signed.pdf',
          url: './api/file.php?folder=komitmen&file=Surat_Komitmen_Bagas_Signed.pdf&owner=u-mhs-5',
          uploadedAt: '2026-10-19',
          size: '480 KB',
          statement: 'Saya berkomitmen mengikuti seluruh sesi OCEP dengan disiplin tinggi.',
        },
      },
    },
    {
      id: 'u-mhs-6',
      id_pendaftaran: 'reg-mhs-6',
      id_periode: 'prd-2026-b1',
      id_peserta: null,
      nim: '2311500519',
      name: 'Putri Maharani',
      email: '2311500519@student.budiluhur.ac.id',
      phone: '081355443322',
      dosenPa: 'Rina Puspitasari, S.Kom., M.T.I.',
      role: 'mahasiswa',
      isActive: true,
      password: 'password123',
      regNumber: 'OCEP/2026/B1/0519',
      registeredAt: '2026-10-20',
      statusPengajuan: 'diajukan',
      sumberPendaftaran: 'mandiri',
      statusVerifAdmin: 'valid',
      verificationStatus: 'Terverifikasi',
      catatanVerifAdmin: 'Seluruh berkas persyaratan valid.',
      statusSeleksiProdi: 'lolos',
      selectionStatus: 'Lolos',
      catatanSeleksiProdi: 'Lolos seleksi akademik prodi, siap ditempatkan ke kelas.',
      statusKelulusan: 'aktif',
      completionStatus: 'Aktif',
      catatanKelulusan: '',
      classId: '',
      groupId: '',
      documents: {
        ktm: { name: 'KTM_Putri_2311500519.pdf', url: './api/file.php?folder=ktm&file=KTM_Putri_2311500519.pdf&owner=u-mhs-6', uploadedAt: '2026-10-20', size: '415 KB' },
        jadwal: { name: 'Jadwal_Kuliah_Putri.pdf', url: './api/file.php?folder=jadwal&file=Jadwal_Kuliah_Putri.pdf&owner=u-mhs-6', uploadedAt: '2026-10-20', size: '310 KB' },
        komitmen: {
          name: 'Surat_Komitmen_Putri_Signed.pdf',
          url: './api/file.php?folder=komitmen&file=Surat_Komitmen_Putri_Signed.pdf&owner=u-mhs-6',
          uploadedAt: '2026-10-20',
          size: '495 KB',
          statement: 'Saya siap berpartisipasi aktif dan menyelesaikan program pertukaran budaya OCEP.',
        },
      },
    },
    {
      id: 'u-mhs-7',
      id_pendaftaran: 'reg-mhs-7',
      id_periode: 'prd-2026-b1',
      id_peserta: null,
      nim: '2311500621',
      name: 'Kevin Sanjaya',
      email: '2311500621@student.budiluhur.ac.id',
      phone: '085677889911',
      dosenPa: 'Budi Santoso, S.T., M.Kom.',
      role: 'mahasiswa',
      isActive: true,
      password: 'password123',
      regNumber: 'OCEP/2026/B1/0621',
      registeredAt: '2026-10-23',
      statusPengajuan: 'diajukan',
      sumberPendaftaran: 'mandiri',
      statusVerifAdmin: 'revisi',
      verificationStatus: 'Perlu Revisi',
      catatanVerifAdmin: 'Mohon unggah ulang Surat Komitmen yang sudah dibubuhi tanda tangan basah/digital serta foto KTM yang lebih jelas.',
      statusSeleksiProdi: 'menunggu',
      selectionStatus: 'Menunggu',
      catatanSeleksiProdi: '',
      statusKelulusan: 'aktif',
      completionStatus: 'Aktif',
      catatanKelulusan: '',
      classId: '',
      groupId: '',
      documents: {
        ktm: { name: 'KTM_Kevin_Blur.jpg', url: './api/file.php?folder=ktm&file=KTM_Kevin_Blur.jpg&owner=u-mhs-7', uploadedAt: '2026-10-23', size: '220 KB' },
        jadwal: { name: 'Jadwal_Kuliah_Kevin.pdf', url: './api/file.php?folder=jadwal&file=Jadwal_Kuliah_Kevin.pdf&owner=u-mhs-7', uploadedAt: '2026-10-23', size: '280 KB' },
        komitmen: {
          name: 'Draft_Komitmen_Kevin_TanpaTTD.pdf',
          url: './api/file.php?folder=komitmen&file=Draft_Komitmen_Kevin_TanpaTTD.pdf&owner=u-mhs-7',
          uploadedAt: '2026-10-23',
          size: '350 KB',
          statement: 'Saya bersedia mengikuti program OCEP.',
        },
      },
    },
    {
      id: 'u-koord-1',
      nim: 'KRD-001',
      name: 'Dr. Ratna Dewi, M.Hum. (Koordinator)',
      email: 'koordinator@budiluhur.ac.id',
      phone: '081899001122',
      dosenPa: '-',
      role: 'koordinator',
      isActive: true,
      password: 'password123',
      classId: '',
      groupId: '',
      documents: {},
    },
    {
      id: 'u-mentor-1',
      nim: 'MTR-001',
      name: 'Sensei Kenji Takahashi & Ms. Larasati',
      email: 'mentor@budiluhur.ac.id',
      phone: '081234567890',
      dosenPa: '-',
      role: 'mentor',
      isActive: true,
      password: 'password123',
      classId: 'cls-1',
      groupId: '',
      documents: {},
    },
    {
      id: 'u-mentor-2',
      nim: 'MTR-002',
      name: 'Ms. Ayaka Sato & Mr. Rizky',
      email: 'mentor2@budiluhur.ac.id',
      phone: '081298765432',
      dosenPa: '-',
      role: 'mentor',
      isActive: true,
      password: 'password123',
      classId: 'cls-2',
      groupId: '',
      documents: {},
    },
    {
      id: 'u-kaprodi-1',
      nim: 'KPD-001',
      name: 'Dr. Arief Wibowo, M.Kom. (Kaprodi)',
      email: 'kaprodi@budiluhur.ac.id',
      phone: '081677889900',
      dosenPa: '-',
      role: 'kaprodi',
      isActive: true,
      password: 'password123',
      classId: '',
      groupId: '',
      documents: {},
    },
  ],
  classes: [
    {
      id: 'cls-0',
      periodId: 'prd-2025-b0',
      mentorId: 'u-mentor-1',
      name: 'Batch 0 - Fuji Alumni Class (Selesai)',
      day: 'Sabtu',
      time: '09:00 - 11:00 WIB',
      schedule: 'Sabtu, 09:00 - 11:00 WIB',
      mentor: 'Sensei Kenji Takahashi & Ms. Larasati',
      quota: 25,
      zoomLink: 'https://zoom.us/j/90011223344',
      level: 'Foundational Exchange',
    },
    {
      id: 'cls-1',
      periodId: 'prd-2026-b1',
      mentorId: 'u-mentor-1',
      name: 'Batch 1 - Sakura Class (Speaking & Culture)',
      day: 'Sabtu',
      time: '09:00 - 11:00 WIB (11:00 - 13:00 JST)',
      schedule: 'Sabtu, 09:00 - 11:00 WIB (11:00 - 13:00 JST)',
      mentor: 'Sensei Kenji Takahashi & Ms. Larasati',
      quota: 25,
      zoomLink: 'https://zoom.us/j/98234112098?pwd=ocep2026budiluhur',
      level: 'Intermediate Conversational',
    },
    {
      id: 'cls-2',
      periodId: 'prd-2026-b1',
      mentorId: 'u-mentor-2',
      name: 'Batch 1 - Garuda Class (Global Discussion)',
      day: 'Sabtu',
      time: '13:00 - 15:00 WIB (15:00 - 17:00 JST)',
      schedule: 'Sabtu, 13:00 - 15:00 WIB (15:00 - 17:00 JST)',
      mentor: 'Ms. Ayaka Sato & Mr. Rizky',
      quota: 20,
      zoomLink: 'https://zoom.us/j/87119023451?pwd=mentoringsession',
      level: 'Everyday English & Exchange',
    },
  ],
  groups: [
    {
      id: 'grp-1',
      name: 'Kelompok 1 - Tokyo-Jakarta Bridge',
      classId: 'cls-1',
      quota: 10,
      waLink: 'https://chat.whatsapp.com/ocep-grp1',
      topic: 'Daily Campus Life & Youth Culture',
      facilitator: 'Haruto (Japan) & Raka (UBL)',
    },
    {
      id: 'grp-2',
      name: 'Kelompok 2 - Fuji-Merapi Circle',
      classId: 'cls-1',
      quota: 10,
      waLink: 'https://chat.whatsapp.com/ocep-grp2',
      topic: 'Culinary Heritage & Local Traditions',
      facilitator: 'Yui (Japan) & Nadia (UBL)',
    },
    {
      id: 'grp-3',
      name: 'Kelompok 3 - Nusantara-Nippon Connect',
      classId: 'cls-2',
      quota: 10,
      waLink: 'https://chat.whatsapp.com/ocep-grp3',
      topic: 'Technology, Innovation & Future Dreams',
      facilitator: 'Sora (Japan) & Siti (UBL)',
    },
  ],
  materials: [
    {
      id: 'mat-1',
      title: 'Module 01: Ice Breaking & Cross-Cultural Greetings',
      category: 'English Conversation',
      classId: 'cls-1',
      uploadedBy: 'Dr. Ratna Dewi, M.Hum. (Koordinator)',
      uploadedAt: '2026-10-12',
      fileType: 'PDF',
      fileName: 'OCEP_Module_01_Greetings.pdf',
      description:
        'Panduan percakapan pembuka bahasa Inggris, perkenalan diri, serta etika komunikasi saat berdiskusi dengan rekan mahasiswa dari Jepang.',
    },
    {
      id: 'mat-2',
      title: 'Module 02: Sharing Local Traditions & Campus Life',
      category: 'Cultural Exchange',
      classId: 'cls-1',
      uploadedBy: 'Dr. Ratna Dewi, M.Hum. (Koordinator)',
      uploadedAt: '2026-10-18',
      fileType: 'PPTX',
      fileName: 'OCEP_Module_02_Cultural_Exchange.pptx',
      description:
        'Kosakata dan kerangka bercerita (storytelling) untuk memperkenalkan budaya Indonesia dan menggali kehidupan kampus di Jepang.',
    },
    {
      id: 'mat-3',
      title: 'Module 03: Expressing Opinions in Group Discussions',
      category: 'Group Discussions',
      classId: 'cls-2',
      uploadedBy: 'Dr. Ratna Dewi, M.Hum. (Koordinator)',
      uploadedAt: '2026-10-22',
      fileType: 'PDF',
      fileName: 'OCEP_Module_03_Group_Discussion_Phrases.pdf',
      description:
        'Frasa penting untuk menyampaikan pendapat secara sopan, bertanya balik, dan menyimpulkan diskusi kelompok.',
    },
  ],
  templates: [
    {
      id: 'tpl-1',
      title: 'Template Surat Keterangan Komitmen Peserta OCEP',
      category: 'Template Komitmen',
      fileName: 'Template_Surat_Komitmen_OCEP_UBL.docx',
      version: 'v1.0',
      isActive: true,
      uploadedBy: 'Dr. Ratna Dewi, M.Hum. (Koordinator)',
      uploadedAt: '2026-10-01',
      description:
        'Wajib diunduh, diisi, ditandatangani oleh mahasiswa, dan diunggah kembali saat pendaftaran OCEP.',
    },
    {
      id: 'tpl-2',
      title: 'Buku Panduan & Tata Tertib Peserta OCEP 2026',
      category: 'Dokumen Panduan',
      fileName: 'Panduan_Peserta_OCEP_2026.pdf',
      version: 'v1.0',
      isActive: true,
      uploadedBy: 'Dr. Ratna Dewi, M.Hum. (Koordinator)',
      uploadedAt: '2026-10-02',
      description:
        'Informasi jadwal kegiatan, aturan kehadiran Zoom, dan kriteria kelulusan program OCEP.',
    },
  ],
  announcements: [
    {
      id: 'ann-1',
      periodId: 'prd-2026-b1',
      periodName: 'Batch 1 - Semester Ganjil 2026/2027 (UBL x Japan)',
      classId: '',
      title: 'Sesi Live Pertemuan 4: Cultural Showcase Indonesia × Japan',
      date: 'Sabtu, 1 November 2026 · 09:00 WIB',
      zoomLink: 'https://zoom.us/j/98234112098?pwd=ocep2026budiluhur',
      meetingId: '982 3411 2098',
      passcode: 'OCEP2026',
      targetClass: 'Semua Kelas',
      note: 'Harap bergabung 10 menit sebelum sesi dimulai dan gunakan format nama: [Kelas_Nama_UBL].',
      active: true,
    },
    {
      id: 'ann-2',
      periodId: 'prd-2026-b1',
      periodName: 'Batch 1 - Semester Ganjil 2026/2027 (UBL x Japan)',
      classId: 'cls-1',
      title: 'Breakout Group Mentoring & Speaking Practice',
      date: 'Rabu, 4 November 2026 · 15:30 WIB',
      zoomLink: 'https://zoom.us/j/87119023451?pwd=mentoringsession',
      meetingId: '871 1902 3451',
      passcode: 'SPEAKUP',
      targetClass: 'Batch 1 - Sakura Class (Speaking & Culture)',
      note: 'Sesi latihan percakapan kelompok kecil bersama mentor dan rekan dari Jepang.',
      active: true,
    },
  ],
  sessions: [
    {
      id: 'prt-cls1-1',
      classId: 'cls-1',
      className: 'Batch 1 - Sakura Class (Speaking & Culture)',
      sessionNumber: 1,
      sessionLabel: 'Pertemuan 1',
      title: 'Pertemuan 1: Ice Breaking & Introductions',
      date: '2026-10-12',
    },
    {
      id: 'prt-cls1-2',
      classId: 'cls-1',
      className: 'Batch 1 - Sakura Class (Speaking & Culture)',
      sessionNumber: 2,
      sessionLabel: 'Pertemuan 2',
      title: 'Pertemuan 2: Campus Life & Traditions',
      date: '2026-10-19',
    },
    {
      id: 'prt-cls2-1',
      classId: 'cls-2',
      className: 'Batch 1 - Garuda Class (Global Discussion)',
      sessionNumber: 1,
      sessionLabel: 'Pertemuan 1',
      title: 'Pertemuan 1: Global Youth Perspectives',
      date: '2026-10-12',
    },
  ],
  attendance: [
    {
      id: 'abs-1',
      studentId: 'u-mhs-1',
      nim: '2211500142',
      studentName: 'Raka Pratama Putra',
      classId: 'cls-1',
      session: 'Pertemuan 1',
      date: '2026-10-12',
      status: 'Hadir',
      note: 'Aktif bertanya dalam breakout room',
    },
    {
      id: 'abs-2',
      studentId: 'u-mhs-2',
      nim: '2211500218',
      studentName: 'Nadia Ayu Lestari',
      classId: 'cls-1',
      session: 'Pertemuan 1',
      date: '2026-10-12',
      status: 'Hadir',
      note: 'Presentasi kelompok sangat baik',
    },
    {
      id: 'abs-3',
      studentId: 'u-mhs-4',
      nim: '2311500304',
      studentName: 'Siti Sarah Azzahra',
      classId: 'cls-2',
      session: 'Pertemuan 1',
      date: '2026-10-12',
      status: 'Izin',
      note: 'Ada ujian susulan kampus',
    },
  ],
  roleLogs: [
    {
      id: 1,
      targetUserId: 'u-mentor-1',
      targetName: 'Sensei Kenji Takahashi & Ms. Larasati',
      targetEmail: 'mentor@budiluhur.ac.id',
      oldRole: 'mahasiswa',
      newRole: 'mentor',
      changedBy: 'Dr. Ratna Dewi, M.Hum. (Koordinator)',
      changedAt: '2026-10-01 09:00:00',
    },
  ],
};

export function getStudentRegNumber(student) {
  if (student?.regNumber) return student.regNumber;
  const suffix = (student?.nim || '0000').slice(-4);
  return `OCEP/2026/B1/${suffix}`;
}

export function getStudentCertificateNumber(student) {
  const suffix = (student?.nim || '0000').slice(-4);
  return `CERT/OCEP-UBL/2026/${suffix}`;
}

function sanitizeData(data) {
  if (!data || typeof data !== 'object') return data;
  if (Array.isArray(data.groups)) {
    data.groups = data.groups.map((g) => ({
      ...g,
      name: (g.name || '').replace(/ÔÇö|â€”|—/g, '-'),
    }));
  }
  return data;
}

export function loadPortalData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return sanitizeData(INITIAL_PORTAL_DATA);
    const parsed = JSON.parse(raw);
    return sanitizeData({
      ...INITIAL_PORTAL_DATA,
      ...parsed,
    });
  } catch {
    return sanitizeData(INITIAL_PORTAL_DATA);
  }
}

export function savePortalData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeData(data)));
  } catch {
    // ignore storage errors
  }
}

export function loadPortalSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function savePortalSession(session) {
  try {
    if (!session) {
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors
  }
}

const PROFILE_DRAFT_KEY = 'ocep_profile_draft';

export function loadProfileDraft() {
  try {
    const raw = sessionStorage.getItem(PROFILE_DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveProfileDraft(draft) {
  try {
    if (draft && (draft.nim || draft.name || draft.phone || draft.dosenPa)) {
      sessionStorage.setItem(PROFILE_DRAFT_KEY, JSON.stringify(draft));
    }
  } catch {
    // ignore storage errors
  }
}

export function clearProfileDraft() {
  try {
    sessionStorage.removeItem(PROFILE_DRAFT_KEY);
  } catch {
    // ignore storage errors
  }
}

const API_BASE = './api';

export async function requestApi(endpoint, body = null, method = 'POST') {
  const url = `${API_BASE}/${endpoint}`;
  try {
    const opts = {
      method,
      credentials: 'include',
      headers: {
        'X-OCEP-Request': '1',
      },
    };
    if (body !== null) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(url, opts);
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: json?.error || `Permintaan gagal (${res.status})`,
      };
    }
    return json || { ok: true };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Tidak dapat menghubungi server backend PHP/MySQL.',
    };
  }
}

// Session & Auth
export async function apiCheckSession() {
  const res = await requestApi('auth.php', null, 'GET');
  if (res && res.ok && res.authenticated && res.data) {
    savePortalData(res.data);
    return { authenticated: true, user: res.user, data: res.data };
  }
  return { authenticated: false, user: null, data: null };
}

export async function apiLogin(identifier, password) {
  const res = await requestApi('auth.php', {
    action: 'login',
    identifier,
    password,
  });
  if (res.ok && res.data) {
    savePortalData(res.data);
  }
  return res;
}

export async function apiLogout() {
  savePortalSession(null);
  return requestApi('auth.php', { action: 'logout' });
}

export async function apiRegister(form) {
  const res = await requestApi('auth.php', {
    action: 'register',
    ...form,
  });
  if (res.ok && res.data) {
    savePortalData(res.data);
  }
  return res;
}

export async function apiResetDemo() {
  const res = await requestApi('index.php', { action: 'reset' });
  localStorage.removeItem(STORAGE_KEY);
  savePortalSession(null);
  return res;
}

// Students Granular Endpoints
export async function apiVerifyStudent(userId, status, note = '') {
  return requestApi('students.php', { action: 'verify', userId, status, note });
}

export async function apiSetCompletionStatus(userId, status, note = '', extra = {}) {
  return requestApi('students.php', { action: 'set_completion', userId, status, note, ...extra });
}

export async function apiSetSelectionStatus(userId, status, note = '') {
  return requestApi('students.php', { action: 'set_selection', userId, status, note });
}

export async function apiAssignClass(userId, classId) {
  return requestApi('students.php', { action: 'assign_class', userId, classId });
}

export async function apiAssignGroup(userId, groupId) {
  return requestApi('students.php', { action: 'assign_group', userId, groupId });
}

export async function apiAddCandidate(form) {
  return requestApi('students.php', { action: 'add_candidate', ...form });
}

export async function apiUpdateProfile(profile) {
  return requestApi('students.php', { action: 'update_profile', ...profile });
}

export async function apiUpdateDocument(docType, document, periodId = '') {
  return requestApi('students.php', { action: 'update_document', docType, document, periodId });
}

export async function apiSubmitRegistration(statusPengajuan = 'diajukan', statement = '', extra = {}) {
  return requestApi('students.php', { action: 'submit_registration', statusPengajuan, statement, ...extra });
}

// Academic Granular Endpoints
export async function apiCreatePeriod(form) {
  return requestApi('academic.php', { action: 'period_create', ...form });
}

export async function apiUpdatePeriod(periodId, form) {
  return requestApi('academic.php', { action: 'period_update', periodId, ...form });
}

export async function apiDeletePeriod(periodId) {
  return requestApi('academic.php', { action: 'period_delete', periodId });
}

export async function apiUpdatePeriodStatus(periodId, status) {
  return requestApi('academic.php', { action: 'period_update_status', periodId, status });
}

export async function apiCreateClass(form) {
  return requestApi('academic.php', { action: 'class_create', ...form });
}

export async function apiUpdateClass(classId, form) {
  return requestApi('academic.php', { action: 'class_update', classId, ...form });
}

export async function apiUpdateClassQuota(classId, quota, mentorId = null) {
  return requestApi('academic.php', { action: 'class_update_quota', classId, quota, mentorId });
}

export async function apiDeleteClass(classId) {
  return requestApi('academic.php', { action: 'class_delete', classId });
}

export async function apiCreateAnnouncement(form) {
  return requestApi('academic.php', { action: 'announcement_create', ...form });
}

export async function apiDeleteAnnouncement(id) {
  return requestApi('academic.php', { action: 'announcement_delete', id });
}

export async function apiCreateTemplate(form) {
  return requestApi('academic.php', { action: 'template_create', ...form });
}

export async function apiToggleTemplate(id, isActive) {
  return requestApi('academic.php', { action: 'template_toggle', id, isActive });
}

export async function apiDeleteTemplate(id) {
  return requestApi('academic.php', { action: 'template_delete', id });
}

export async function apiCreateGroup(form) {
  return requestApi('academic.php', { action: 'group_create', ...form });
}

export async function apiDeleteGroup(groupId) {
  return requestApi('academic.php', { action: 'group_delete', groupId });
}

export async function apiCreateMaterial(form) {
  return requestApi('academic.php', { action: 'material_create', ...form });
}

export async function apiDeleteMaterial(id) {
  return requestApi('academic.php', { action: 'material_delete', id });
}

export async function apiCreateSession(form) {
  return requestApi('academic.php', { action: 'session_create', ...form });
}

export async function apiMarkAttendance(studentId, session, date, status, note) {
  return requestApi('academic.php', {
    action: 'attendance_mark',
    studentId,
    session,
    date,
    status,
    note,
  });
}

export async function apiImportAttendance(rows, defaultSession, defaultDate, classId = 'all') {
  return requestApi('academic.php', {
    action: 'attendance_import',
    rows,
    defaultSession,
    defaultDate,
    classId,
  });
}

export function getExportAttendanceXlsxUrl(classId = 'all', session = 'Pertemuan 1', date = '') {
  return `${API_BASE}/academic.php?action=export_xlsx&classId=${encodeURIComponent(classId)}&session=${encodeURIComponent(session)}&date=${encodeURIComponent(date)}`;
}

export async function apiUploadAttendanceXlsx(file, defaultSession = 'Pertemuan 1', defaultDate = '', classId = 'all') {
  if (!file) return { ok: false, error: 'Pilih file Excel (.xlsx) terlebih dahulu.' };
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', 'xlsx_absensi');
  formData.append('defaultSession', defaultSession);
  formData.append('defaultDate', defaultDate);
  formData.append('classId', classId);

  try {
    const res = await fetch(`${API_BASE}/upload.php`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'X-OCEP-Request': '1',
      },
      body: formData,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: json?.error || `Gagal mengimpor file .xlsx (${res.status})`,
      };
    }
    if (json?.data) {
      savePortalData(json.data);
    }
    return json || { ok: true };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Gagal menghubungi server untuk unggah Excel (.xlsx).',
    };
  }
}

// User & Role Management (Koordinator)
export async function apiChangeUserRole(userId, role) {
  return requestApi('users.php', { action: 'change_role', userId, role });
}

export async function apiCreateUser(form) {
  return requestApi('users.php', { action: 'create', ...form });
}

export async function apiToggleUserActive(userId, isActive) {
  return requestApi('users.php', { action: 'toggle_active', userId, isActive });
}

export async function fetchPortalDataFromMySQL() {
  const sess = await apiCheckSession();
  if (sess.authenticated && sess.data) {
    return { connected: true, data: sess.data, user: sess.user };
  }
  const res = await requestApi('index.php', null, 'GET');
  if (res.ok && res.data) {
    savePortalData(res.data);
    return { connected: true, data: res.data, user: res.user };
  }
  return { connected: false, data: null, user: null };
}

export async function resetPortalDataInMySQL() {
  const res = await apiResetDemo();
  return { connected: res.ok, data: INITIAL_PORTAL_DATA };
}

export async function uploadFileToServer(file, folder = 'dokumen') {
  if (!file) return null;
  const urls = ['./api/upload.php', 'http://localhost/OCEP/api/upload.php'];
  for (const url of urls) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);
      const res = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'X-OCEP-Request': '1',
        },
        body: formData,
      });
      if (!res.ok) continue;
      const json = await res.json();
      if (json && json.ok) {
        return {
          name: json.fileName || file.name,
          url: json.fileUrl || '',
          size: json.size || `${Math.max(1, Math.round(file.size / 1024))} KB`,
          uploadedAt: json.uploadedAt || new Date().toISOString().slice(0, 10),
        };
      }
    } catch {
      // fallback
    }
  }
  return {
    name: file.name,
    url: '',
    size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
    uploadedAt: new Date().toISOString().slice(0, 10),
  };
}
