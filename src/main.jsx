import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  Compass,
  FileCheck,
  Globe2,
  GraduationCap,
  Heart,
  Layers,
  Lightbulb,
  LogIn,
  Menu,
  MessageCircle,
  MessagesSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
} from "lucide-react";
import PortalSystem from "./PortalSystem";
import { useRoute } from "./router";
import "./styles.css";

const navigation = [
  ["Beranda", "home"],
  ["Tentang Program", "about"],
  ["Kegiatan", "activities"],
  ["Dokumentasi", "gallery"],
  ["Pengalaman", "experiences"],
  ["Portal SIAKAD", "portal-section"],
  ["FAQ", "faq"],
];

const pillars = [
  {
    icon: MessagesSquare,
    title: "Praktik Percakapan Bahasa Inggris Nyata",
    text: "Sesi dialog mingguan berbasis topik kehidupan nyata, presentasi santai, dan diskusi interaktif bersama rekan mahasiswa dari Jepang.",
    color: "blue",
  },
  {
    icon: Globe2,
    title: "Pertukaran Budaya Bilateral",
    text: "Eksplorasi tradisi, kuliner lokal, kehidupan kampus, dan perspektif sosial kedua negara secara langsung dan terbuka.",
    color: "red",
  },
  {
    icon: Users,
    title: "Jejaring Global & Persahabatan",
    text: "Membangun pertemanan lintas batas yang bertahan lama di luar ruang kelas digital, membuka peluang kolaborasi masa depan.",
    color: "blue",
  },
  {
    icon: Award,
    title: "Pengakuan & Portofolio Akademik",
    text: "Penilaian keaktifan berkala, verifikasi kehadiran, serta sertifikat resmi dari Universitas Budi Luhur dan mitra program.",
    color: "red",
  },
];

const programActivities = [
  {
    icon: MessagesSquare,
    title: "English Speaking & Small Talk",
    tag: "KOMUNIKASI AKTIF",
    text: "Membongkar rasa canggung berbicara bahasa Inggris melalui percakapan santai seputar tren anak muda, hobi, dan kehidupan perkuliahan.",
    image: "/assets/conversation.jpg",
  },
  {
    icon: Globe2,
    title: "Cultural Exchange Showcase",
    tag: "KULTUR & TRADISI",
    text: "Sesi presentasi audio-visual saling bertukar kebiasaan unik, festival daerah, kuliner nusantara, dan kebudayaan modern Jepang.",
    image: "/assets/culture.jpg",
  },
  {
    icon: Lightbulb,
    title: "Cross-Cultural Group Discussion",
    tag: "DISKUSI TEMATIK",
    text: "Diskusi kelompok kecil (breakout rooms) membedah topik teknologi, gaya hidup, karier global, dan inovasi masa depan.",
    image: "/assets/discussion.jpg",
  },
  {
    icon: Users,
    title: "Bilateral Team Project & Collaboration",
    tag: "KOLABORASI",
    text: "Kolaborasi proyek akhir bersama mahasiswa Jepang untuk mempresentasikan ide dan solusi bersama secara kreatif.",
    image: "/assets/friendship.jpg",
  },
];

const timelineSteps = [
  {
    step: "Tahap 1",
    title: "Pendaftaran & Seleksi Berkas",
    desc: "Mahasiswa mengisi biodata, mengunggah KTM, jadwal kuliah semester berjalan, dan surat komitmen resmi.",
  },
  {
    step: "Tahap 2",
    title: "Verifikasi, Seleksi & Pembagian Kelas",
    desc: "Koordinator memverifikasi berkas administrasi, Kaprodi menetapkan seleksi akademik, lalu Koordinator menempatkan peserta ke kelas dan Mentor membagi kelompok diskusi.",
  },
  {
    step: "Tahap 3",
    title: "Sesi Interaktif Online (Zoom)",
    desc: "Pertemuan langsung terjadwal bersama rekan dari Jepang dipandu mentor berpengalaman dengan materi terstruktur.",
  },
  {
    step: "Tahap 4",
    title: "Evaluasi & Sertifikasi Kelulusan",
    desc: "Perekapan absensi, penilaian tugas akhir kelompok, serta penetapan status kelulusan peserta berprestasi.",
  },
];

const realStories = [
  {
    name: "Raka Pratama Putra",
    role: "Mahasiswa TI Universitas Budi Luhur",
    cohort: "OCEP Peserta Batch 1",
    text: "Awalnya saya gugup berbicara bahasa Inggris. Di OCEP, suasananya sangat suportif. Kami saling belajar bahasa dan sekarang saya punya rekan diskusi tetap dari Tokyo.",
  },
  {
    name: "Nadia Ayu Lestari",
    role: "Mahasiswa Sistem Informasi UBL",
    cohort: "OCEP Peserta Batch 1",
    text: "Sesi presentasi budaya membuka mata saya tentang etika komunikasi di Jepang. Modul materi di portal sangat membantu memperkaya kosakata sehari-hari.",
  },
  {
    name: "Siti Sarah Azzahra",
    role: "Mahasiswa Ilmu Komunikasi UBL",
    cohort: "OCEP Peserta Batch 1",
    text: "Breakout room bersama mahasiswa Jepang membuat kami bisa berdiskusi mendalam tentang film, musik, dan rencana studi lanjut. Sangat direkomendasikan!",
  },
];

const questions = [
  [
    "Apa itu program OCEP?",
    "OCEP (One Classroom, Bigger World) adalah inisiatif pertukaran budaya dan pengasahan kemampuan percakapan bahasa Inggris yang menghubungkan mahasiswa Universitas Budi Luhur dengan rekan mahasiswa di Jepang secara daring.",
  ],
  [
    "Apakah harus fasih berbahasa Inggris untuk mendaftar?",
    "Tidak harus fasih. OCEP dirancang sebagai ruang yang ramah dan inklusif untuk melatih kepercayaan diri berbicara bahasa Inggris tanpa rasa takut salah.",
  ],
  [
    "Bagaimana format dan jadwal pelaksanaan kegiatan?",
    "Kegiatan dilaksanakan secara online melalui Zoom pada akhir pekan (biasanya hari Sabtu), dilengkapi dengan pembagian kelompok kecil (breakout rooms) agar semua peserta aktif berbicara.",
  ],
  [
    "Apa saja syarat pendaftaran mahasiswa?",
    "Mahasiswa aktif Universitas Budi Luhur, memiliki komitmen hadir tepat waktu, mengunggah KTM, jadwal kuliah, dan menandatangani Surat Keterangan Komitmen.",
  ],
  [
    "Apakah peserta mendapatkan sertifikat?",
    "Ya, mahasiswa yang memenuhi kuota kehadiran minimal dan menyelesaikan rangkaian kegiatan akan memperoleh status Lulus serta sertifikat resmi OCEP.",
  ],
];

function Logo({ footer = false }) {
  return (
    <a
      className={`logo ${footer ? "footer-logo" : ""}`}
      href="#home"
      aria-label="Beranda OCEP"
    >
      <img src="./favicon.svg" alt="" width="38" height="38" />
      <div className="logo-text">
        <strong>OCEP</strong>
        <span>One Classroom, Bigger World</span>
      </div>
    </a>
  );
}

function SectionHeading({ title, link, href }) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {link && (
        <a className="text-link" href={href}>
          {link}
          <ArrowRight size={15} />
        </a>
      )}
    </div>
  );
}

function App() {
  const [route, navigate] = useRoute();
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState("home");
  const [overview, setOverview] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(null);
  const dialog = useRef(null);
  const closeButton = useRef(null);
  const modalOpen = overview || galleryIndex !== null;

  const isPortalRoute =
    route === "/login" || route === "/register" || route === "/dashboard";

  useEffect(() => {
    if (isPortalRoute) return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        }),
      { rootMargin: "-15% 0px -65% 0px" },
    );
    document
      .querySelectorAll("main section[id]")
      .forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [isPortalRoute]);

  useEffect(() => {
    if (!modalOpen) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const handleKey = (event) => {
      if (event.key === "Escape") {
        setOverview(false);
        setGalleryIndex(null);
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKey);
      previousFocus?.focus();
    };
  }, [modalOpen]);

  if (isPortalRoute) {
    return (
      <PortalSystem
        route={route}
        onNavigate={navigate}
        onClose={() => navigate("/")}
      />
    );
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Menuju konten utama
      </a>

      <header className="site-header">
        <div className="nav-shell container">
          <Logo />
          <nav
            id="main-navigation"
            className={menuOpen ? "navigation is-open" : "navigation"}
            aria-label="Navigasi Utama"
          >
            {navigation.map(([label, id]) => (
              <a
                key={id}
                className={active === id ? "active" : ""}
                href={`#${id}`}
                aria-current={active === id ? "location" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="header-cta-group">
            <button
              type="button"
              className="button button-outline nav-cta"
              onClick={() => navigate("/register")}
            >
              <UserPlus size={15} /> Daftar Mahasiswa
            </button>
            <button
              type="button"
              className="button button-primary nav-cta"
              onClick={() => navigate("/login")}
            >
              <LogIn size={15} /> Portal SIAKAD
            </button>
          </div>
          <button
            className="menu-button"
            type="button"
            aria-label={menuOpen ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main id="main">
        <section id="home" className="hero">
          <div className="hero-wash" aria-hidden="true" />
          <div className="container hero-layout">
            <div className="hero-copy">
              <div className="hero-badge">
                <span className="flag flag-id" />
                <span>UNIVERSITAS BUDI LUHUR</span>
                <span className="badge-divider">×</span>
                <span className="flag flag-jp" />
                <span>JAPAN YOUTH EXCHANGE</span>
              </div>

              <h1>
                Jembatan Bahasa & Budaya Antara <span>Indonesia</span> dan{" "}
                <span>Jepang</span>.
              </h1>

              <p className="hero-description">
                OCEP menghubungkan mahasiswa Universitas Budi Luhur dengan rekan
                mahasiswa dari Jepang dalam kelas kolaboratif daring. Bangun
                rasa percaya diri berbahasa Inggris, perluas wawasan budaya, dan
                jalin persahabatan internasional.
              </p>

              <div className="hero-buttons">
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => navigate("/register")}
                >
                  <UserPlus size={16} /> Pendaftaran Mahasiswa Baru
                </button>
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => navigate("/login")}
                >
                  <LogIn size={16} /> Masuk ke Portal OCEP
                </button>
              </div>

              <div className="hero-metrics">
                <div className="metric-item">
                  <strong>2 Negara</strong>
                  <span>Indonesia & Jepang</span>
                </div>
                <div className="metric-divider" />
                <div className="metric-item">
                  <strong>Interaktif</strong>
                  <span>Live Breakout Rooms</span>
                </div>
                <div className="metric-divider" />
                <div className="metric-item">
                  <strong>Tersertifikasi</strong>
                  <span>SIAKAD & Rekognisi</span>
                </div>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-image-card">
                <img
                  className="hero-image"
                  src="./assets/ocep-hero.webp"
                  alt="Ilustrasi kolaborasi mahasiswa Universitas Budi Luhur dan mahasiswa Jepang"
                  width="1536"
                  height="1024"
                  fetchPriority="high"
                />
                <div className="hero-image-caption">
                  <div>
                    <strong>One Classroom, Bigger World</strong>
                    <small>
                      Sesi daring terpadu untuk pertukaran bahasa dan perspektif
                      global
                    </small>
                  </div>
                  <span className="live-status-pill">
                    <span className="live-dot" /> Program Aktif
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="about section-space">
          <div className="container">
            <SectionHeading
              title="Mengapa Mengikuti Program OCEP?"
              link="Pelajari Kegiatan"
              href="#activities"
            />
            <div className="pillars-grid">
              {pillars.map(({ icon: Icon, title, text, color }) => (
                <article className="pillar-card" key={title}>
                  <div className={`pillar-icon ${color}`}>
                    <Icon size={24} />
                  </div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>

            <div className="program-summary-box">
              <div className="summary-col">
                <h3>Tentang OCEP</h3>
                <p>
                  OCEP adalah wadah pembelajaran berbasis komunitas yang
                  dirintis untuk memberikan ruang praktik nyata bagi mahasiswa.
                  Tidak seperti kursus konvensional yang berfokus pada hafalan
                  tata bahasa, OCEP mengutamakan keberanian menyampaikan
                  gagasan, saling menyimak cerita antarbudaya, dan kerja sama
                  kelompok.
                </p>
              </div>
              <div className="summary-features">
                <div className="feature-check">
                  <Check size={18} className="text-red" />
                  <span>
                    Dosen PA & Pembimbing terlibat dalam validasi peserta
                  </span>
                </div>
                <div className="feature-check">
                  <Check size={18} className="text-red" />
                  <span>
                    Materi kurikulum terstruktur dan diunggah langsung oleh
                    mentor
                  </span>
                </div>
                <div className="feature-check">
                  <Check size={18} className="text-red" />
                  <span>
                    Absensi dan rekapan penilaian terpantau langsung melalui
                    portal
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="activities" className="activities section-space">
          <div className="container">
            <SectionHeading
              title="Aktivitas & Topik Pembelajaran"
              link="Lihat Dokumentasi"
              href="#gallery"
            />
            <div className="activities-grid">
              {programActivities.map(
                ({ icon: Icon, title, tag, text, image }) => (
                  <article className="activity-card" key={title}>
                    <div className="activity-image-wrap">
                      <img
                        src={`.${image}`}
                        alt={title}
                        loading="lazy"
                        width="600"
                        height="380"
                      />
                      <span className="activity-tag-badge">{tag}</span>
                    </div>
                    <div className="activity-content">
                      <div className="activity-title-row">
                        <Icon size={18} className="text-blue" />
                        <h3>{title}</h3>
                      </div>
                      <p>{text}</p>
                    </div>
                  </article>
                ),
              )}
            </div>

            {/* Alur Program */}
            <div className="timeline-section">
              <h3 className="sub-heading">Alur Perjalanan Program OCEP</h3>
              <div className="timeline-grid">
                {timelineSteps.map(({ step, title, desc }, idx) => (
                  <div className="timeline-card" key={step}>
                    <span className="timeline-step">{step}</span>
                    <h4>{title}</h4>
                    <p>{desc}</p>
                    {idx < timelineSteps.length - 1 && (
                      <span className="timeline-line" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="gallery" className="gallery section-space">
          <div className="container">
            <SectionHeading title="Dokumentasi & Ruang Kolaborasi" />
            <div className="gallery-layout-grid">
              {programActivities.map((item, idx) => (
                <div
                  className="gallery-frame"
                  key={item.title}
                  onClick={() => setGalleryIndex(idx)}
                >
                  <img
                    src={`.${item.image}`}
                    alt={item.title}
                    loading="lazy"
                    width="600"
                    height="400"
                  />
                  <div className="gallery-caption-overlay">
                    <strong>{item.title}</strong>
                    <span>{item.tag}</span>
                  </div>
                  <span className="gallery-zoom-icon">
                    <ArrowUpRight size={18} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="experiences" className="experiences section-space">
          <div className="container">
            <SectionHeading title="Pengalaman Peserta OCEP" />
            <div className="stories-grid">
              {realStories.map(({ name, role, cohort, text }) => (
                <article className="story-card" key={name}>
                  <p className="story-body">“{text}”</p>
                  <div className="story-author">
                    <div className="author-avatar">{name.charAt(0)}</div>
                    <div>
                      <strong>{name}</strong>
                      <small>{role}</small>
                      <span className="author-cohort">{cohort}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="portal-section" className="portal-showcase section-space">
          <div className="container">
            <SectionHeading title="Portal Terpadu SIAKAD OCEP" />
            <div className="portal-roles-grid">
              <div className="role-showcase-box">
                <div className="role-box-header">
                  <div className="pillar-icon red">
                    <UserPlus size={22} />
                  </div>
                  <div>
                    <h3>Mahasiswa Peserta</h3>
                    <small>Pendaftaran & Materi</small>
                  </div>
                </div>
                <p>
                  Registrasi mandiri per periode (Draft/Diajukan), unduh
                  template surat komitmen, unggah berkas ke storage privat, dan
                  akses materi serta link Zoom.
                </p>
                <button
                  type="button"
                  className="button button-primary btn-sm full-width"
                  onClick={() => navigate("/register")}
                >
                  Buka Formulir Pendaftaran
                </button>
              </div>

              <div className="role-showcase-box">
                <div className="role-box-header">
                  <div className="pillar-icon blue">
                    <BookOpen size={22} />
                  </div>
                  <div>
                    <h3>Kaprodi</h3>
                    <small>Seleksi Akademik Prodi</small>
                  </div>
                </div>
                <p>
                  Meninjau pendaftar yang telah terverifikasi administrasi,
                  menginput mahasiswa rekomendasi prodi, serta menetapkan hasil
                  seleksi akademik (Lolos/Tidak Lolos).
                </p>
                <button
                  type="button"
                  className="button button-outline btn-sm full-width"
                  onClick={() => navigate("/login")}
                >
                  Login Kaprodi
                </button>
              </div>

              <div className="role-showcase-box">
                <div className="role-box-header">
                  <div className="pillar-icon blue">
                    <Layers size={22} />
                  </div>
                  <div>
                    <h3>Mentor Kelas</h3>
                    <small>Kelompok & Presensi .xlsx</small>
                  </div>
                </div>
                <p>
                  Mengelola pembagian peserta kelas ke sub-kelompok diskusi,
                  mengisi presensi tiap pertemuan, serta melakukan Import &
                  Export rekap absensi Excel (.xlsx).
                </p>
                <button
                  type="button"
                  className="button button-outline btn-sm full-width"
                  onClick={() => navigate("/login")}
                >
                  Login Mentor
                </button>
              </div>

              <div className="role-showcase-box">
                <div className="role-box-header">
                  <div className="pillar-icon red">
                    <GraduationCap size={22} />
                  </div>
                  <div>
                    <h3>Koordinator</h3>
                    <small>Manajemen Penuh OCEP</small>
                  </div>
                </div>
                <p>
                  Mengelola periode OCEP, template komitmen, verifikasi berkas,
                  kelas & kuota, plotting peserta, materi utama, pengumuman
                  Zoom, user role, dan kelulusan akhir.
                </p>
                <button
                  type="button"
                  className="button button-outline btn-sm full-width"
                  onClick={() => navigate("/login")}
                >
                  Login Koordinator
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="partners">
          <div className="container">
            <div className="partner-strip">
              <div className="university-brand">
                <img
                  src="./assets/budi_luhur.png"
                  alt="Logo Universitas Budi Luhur"
                  width="54"
                  height="54"
                  loading="lazy"
                />
                <div>
                  <strong>Universitas Budi Luhur</strong>
                  <span>Jakarta, Indonesia</span>
                </div>
              </div>
              <div className="partner-symbol">
                <span>Program Kolaborasi Antarbangsa</span>
              </div>
              <div className="japan-brand">
                <div>
                  <strong>Japan Exchange Community</strong>
                  <span>日本の学習パートナー</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="faq section-space">
          <div className="container">
            <SectionHeading title="Pertanyaan yang Sering Diajukan" />
            <div className="faq-grid">
              {questions.map(([question, answer]) => (
                <details key={question} className="faq-item">
                  <summary>
                    <span>{question}</span>
                    <Plus size={16} />
                  </summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className="contact">
          <div className="container contact-inner">
            <h2>Mulai Langkah Baru Menuju Percakapan Global.</h2>
            <p>
              Daftarkan diri Anda sekarang atau masuk ke portal untuk mengakses
              materi dan jadwal sesi OCEP berikutnya.
            </p>
            <div className="contact-actions">
              <button
                type="button"
                className="button button-white"
                onClick={() => navigate("/register")}
              >
                <UserPlus size={16} /> Daftar Mahasiswa Baru
              </button>
              <button
                type="button"
                className="button button-outline-white"
                onClick={() => navigate("/login")}
              >
                <LogIn size={16} /> Masuk ke Portal OCEP
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-main">
          <div className="footer-about">
            <Logo footer />
            <p>
              Program kolaborasi belajar bersama antara mahasiswa Universitas
              Budi Luhur, Indonesia, dan rekan mahasiswa di Jepang.
            </p>
          </div>
          <div className="footer-links">
            <h4>Navigasi</h4>
            <a href="#about">Tentang Program</a>
            <a href="#activities">Kegiatan</a>
            <a href="#gallery">Dokumentasi</a>
          </div>
          <div className="footer-links">
            <h4>Layanan Peserta</h4>
            <a href="#portal-section">Portal SIAKAD</a>
            <a href="#experiences">Pengalaman Peserta</a>
            <a href="#faq">FAQ</a>
          </div>
          <div className="footer-contact">
            <h4>Penyelenggara</h4>
            <p>Universitas Budi Luhur</p>
            <small>
              Jl. Ciledug Raya, Petukangan Utara, Jakarta Selatan 12260
            </small>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="container footer-bottom-inner">
            <p>
              © {new Date().getFullYear()} OCEP · Universitas Budi Luhur × Japan
              Exchange.
            </p>
            <p>One Classroom, Bigger World.</p>
          </div>
        </div>
      </footer>

      {/* Gallery Lightbox */}
      {galleryIndex !== null && (
        <div className="modal-backdrop" onClick={() => setGalleryIndex(null)}>
          <div
            className="modal gallery-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={closeButton}
              className="modal-close"
              type="button"
              aria-label="Tutup pratinjau"
              onClick={() => setGalleryIndex(null)}
            >
              <X size={20} />
            </button>
            <img
              src={`.${programActivities[galleryIndex].image}`}
              alt={programActivities[galleryIndex].title}
            />
            <div className="gallery-modal-caption">
              <div>
                <strong>{programActivities[galleryIndex].title}</strong>
                <p>{programActivities[galleryIndex].text}</p>
              </div>
              <div className="gallery-controls">
                <button
                  type="button"
                  aria-label="Foto sebelumnya"
                  onClick={() =>
                    setGalleryIndex(
                      (galleryIndex + programActivities.length - 1) %
                        programActivities.length,
                    )
                  }
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Foto berikutnya"
                  onClick={() =>
                    setGalleryIndex(
                      (galleryIndex + 1) % programActivities.length,
                    )
                  }
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
