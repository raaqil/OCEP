import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, LogIn } from 'lucide-react';
import { getBasePath } from '../router';
import { request } from '../portalData';
import { Field, Footer, ErrorState } from './ui';

export default function Auth({ register, navigate, onLogin }) {
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', passwordConfirmation: '' });
  const change = key => e => { setForm({ ...form, [key]: e.target.value }); setError(''); };
  const submit = async e => {
    e.preventDefault(); if (busy) return; setError(''); setSuccess('');
    if (register && !form.email.toLowerCase().endsWith('@budiluhur.ac.id')) { setError('Gunakan email kampus @budiluhur.ac.id.'); return; }
    if (register && form.password !== form.passwordConfirmation) { setError('Konfirmasi password belum sesuai.'); return; }
    setBusy(true);
    try {
      const result = await request('auth.php', register ? { action: 'register', ...form } : { action: 'login', identifier: form.email, password: form.password });
      if (register) { setSuccess(result.message); setForm({ name: '', email: '', phone: '', password: '', passwordConfirmation: '' }); }
      else onLogin(result);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  return <div className="o-auth"><header className="o-public-header"><a href={`${getBasePath()}/`} onClick={e => { e.preventDefault(); navigate('/'); }}><ArrowLeft size={16} /> Kembali ke beranda</a><span>OCEP · Universitas Budi Luhur</span></header><main className="o-auth-main"><section className="o-auth-brand"><img src={`${getBasePath()}/assets/budi_luhur.png`} width="64" height="64" alt="Universitas Budi Luhur" /><h1>Satu ruang belajar.<br />Lebih banyak perspektif.</h1><p>Latih percakapan bahasa Inggris, kenali budaya, dan terhubung melalui OCEP.</p><div className="o-auth-roles"><strong>Satu pintu untuk seluruh peran</strong><p>Koordinator · Kaprodi · Mentor · Mahasiswa</p><small>Masuk menggunakan akun yang terdaftar. Hak akses mengikuti penugasan Anda.</small></div></section><section className="o-auth-form"><h2>{register ? 'Buat akun mahasiswa' : 'Selamat datang kembali'}</h2><p>{register ? 'Buat akun terlebih dahulu. Pendaftaran program dan pengunggahan berkas dilakukan setelah masuk.' : 'Masukkan email dan password untuk membuka ruang OCEP Anda.'}</p>{success ? <div className="o-success" role="status"><h3>Akun berhasil dibuat</h3><p>{success}</p><button className="o-btn primary" onClick={() => navigate('/login')}>Menuju halaman masuk</button></div> : <form className="o-form" onSubmit={submit}>{register && <Field label="Nama lengkap" required autoComplete="name" maxLength={140} value={form.name} onChange={change('name')} />}<Field label={register ? 'Email kampus' : 'Email'} type="email" autoComplete="username" required maxLength={140} placeholder={register ? '241150129@budiluhur.ac.id' : 'Alamat email terdaftar'} value={form.email} onChange={change('email')} hint={register ? 'Gunakan domain budiluhur.ac.id.' : undefined} />{register && <Field label="Nomor telepon" type="tel" required autoComplete="tel" pattern="\+?[0-9][0-9 ()\-]{7,23}" placeholder="Nomor telepon aktif" value={form.phone} onChange={change('phone')} />}<Field label="Password" hint={register ? '10–72 karakter, mengandung huruf dan angka.' : undefined}>{id => <div className="o-password"><input id={id} required minLength={register ? 10 : 1} maxLength={72} type={visible ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} value={form.password} onChange={change('password')} /><button type="button" aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>}</Field>{register && <Field label="Konfirmasi password" required type={visible ? 'text' : 'password'} autoComplete="new-password" value={form.passwordConfirmation} onChange={change('passwordConfirmation')} hint={form.passwordConfirmation && form.password !== form.passwordConfirmation ? 'Konfirmasi belum sesuai.' : undefined} />}{error && <ErrorState message={error} />}<button className="o-btn primary" disabled={busy}><LogIn size={17} />{busy ? 'Memproses…' : register ? 'Buat akun mahasiswa' : 'Masuk'}</button></form>}<p className="o-auth-link">{register ? 'Sudah memiliki akun?' : 'Belum memiliki akun mahasiswa?'} <button onClick={() => navigate(register ? '/login' : '/register')}>{register ? 'Masuk' : 'Daftar mahasiswa'}</button></p></section></main><Footer /></div>;
}
