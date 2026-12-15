import { Link } from 'react-router-dom';
import {
  GraduationCap,
  FileText,
  BookOpenText,
  ListChecks,
  Layers,
  Clock,
  Sparkles,
  UploadCloud,
  BrainCircuit,
  Trophy,
  CheckCircle2,
  Menu,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const features = [
  {
    icon: FileText,
    title: 'Ekstraksi PDF Otomatis',
    text: 'Unggah dokumen PDF hingga 20 MB, teks diekstrak otomatis termasuk hasil scan melalui OCR.',
  },
  {
    icon: BookOpenText,
    title: 'Rangkuman AI',
    text: 'AI membaca isi dokumen dan menyusun rangkuman per bagian dengan poin-poin penting.',
  },
  {
    icon: ListChecks,
    title: 'Smart Quiz',
    text: 'Soal pilihan ganda, benar-salah, dan pertanyaan singkat dibuat langsung dari materi Anda.',
  },
  {
    icon: Layers,
    title: 'Flashcards',
    text: 'Kartu belajar interaktif dengan mode flip, shuffle, dan navigasi yang nyaman.',
  },
  {
    icon: Clock,
    title: 'Riwayat Belajar',
    text: 'Semua progres, skor kuis, dan rangkuman tersimpan sehingga bisa diakses kapan saja.',
  },
  {
    icon: BrainCircuit,
    title: 'Belajar Lebih Efisien',
    text: 'Fokus pada poin penting tanpa harus membaca seluruh dokumen secara manual.',
  },
];

const steps = [
  {
    icon: UploadCloud,
    title: '1. Unggah PDF',
    text: 'Pilih materi kuliah atau materi belajar Anda dalam format PDF.',
  },
  {
    icon: Sparkles,
    title: '2. AI Memproses',
    text: 'StudyBuddy membaca dokumen dan membangun rangkuman, kuis, serta flashcards.',
  },
  {
    icon: Trophy,
    title: '3. Belajar & Ukur Skor',
    text: 'Pelajari rangkuman, kerjakan kuis, dan pantau progres nilai Anda.',
  },
];

function LaptopIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="rounded-2xl border-8 border-[#e9d5dd] bg-white shadow-soft">
        <div className="flex items-center gap-1.5 border-b border-pinkpastel/60 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-dustypink/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-pinkpastel" />
          <span className="h-2.5 w-2.5 rounded-full bg-pinkpastel/70" />
          <span className="ml-3 text-[10px] font-medium text-monkeygrey/70">studybuddy.app/dashboard</span>
        </div>
        <div className="space-y-3 p-5 text-left">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] text-monkeygrey">Selamat datang kembali,</p>
              <p className="text-sm font-semibold text-[#4a4a4a]">Mahasiswa StudyBuddy</p>
            </div>
            <span className="rounded-full bg-pinkpastel/60 px-2.5 py-1 text-[10px] font-semibold text-dustypink">
              4 Dokumen
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-softbg p-3">
              <BookOpenText className="mb-1 h-4 w-4 text-dustypink" />
              <p className="text-xs font-semibold text-[#4a4a4a]">AI Summary</p>
              <p className="text-[10px] text-monkeygrey">3 rangkuman siap</p>
            </div>
            <div className="rounded-xl bg-softbg p-3">
              <ListChecks className="mb-1 h-4 w-4 text-dustypink" />
              <p className="text-xs font-semibold text-[#4a4a4a]">Smart Quiz</p>
              <p className="text-[10px] text-monkeygrey">Rata-rata 87</p>
            </div>
            <div className="rounded-xl bg-softbg p-3">
              <Layers className="mb-1 h-4 w-4 text-dustypink" />
              <p className="text-xs font-semibold text-[#4a4a4a]">Flashcards</p>
              <p className="text-[10px] text-monkeygrey">32 kartu aktif</p>
            </div>
            <div className="rounded-xl bg-softbg p-3">
              <CheckCircle2 className="mb-1 h-4 w-4 text-dustypink" />
              <p className="text-xs font-semibold text-[#4a4a4a]">Status</p>
              <p className="text-[10px] text-monkeygrey">Semua siap</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-pinkpastel bg-pinkpastel/30 px-3 py-2">
            <Sparkles className="h-4 w-4 text-dustypink" />
            <p className="text-[10px] text-monkeygrey">Bab 3 berhasil dirangkum oleh AI ✨</p>
          </div>
        </div>
      </div>
      <div className="mx-auto h-3 w-[110%] -translate-x-[5%] rounded-b-2xl rounded-t-sm bg-[#e9d5dd]" />
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-softbg">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-pinkpastel/60 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <a href="#home" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-dustypink text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="text-lg font-semibold text-[#4a4a4a]">
              Study<span className="text-dustypink">Buddy</span>
            </span>
          </a>
          <nav className="hidden items-center gap-6 text-sm font-medium text-monkeygrey md:flex">
            <a href="#home" className="transition hover:text-dustypink">Home</a>
            <a href="#fitur" className="transition hover:text-dustypink">Fitur</a>
            <a href="#tentang" className="transition hover:text-dustypink">Tentang</a>
            {user ? (
              <Link to="/dashboard" className="btn-primary !px-5 !py-2">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost">Login</Link>
                <Link to="/register" className="btn-primary !px-5 !py-2">Register</Link>
              </>
            )}
          </nav>
          <button className="btn-ghost md:hidden" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu">
            <Menu className="h-5 w-5" />
          </button>
        </div>
        {menuOpen && (
          <div className="animate-fadeUp space-y-2 border-t border-pinkpastel/60 bg-white px-4 py-4 text-sm font-medium text-monkeygrey md:hidden">
            <a href="#home" className="block" onClick={() => setMenuOpen(false)}>Home</a>
            <a href="#fitur" className="block" onClick={() => setMenuOpen(false)}>Fitur</a>
            <a href="#tentang" className="block" onClick={() => setMenuOpen(false)}>Tentang</a>
            {user ? (
              <Link to="/dashboard" className="btn-primary w-full">Dashboard</Link>
            ) : (
              <div className="flex gap-3">
                <Link to="/login" className="btn-secondary flex-1">Login</Link>
                <Link to="/register" className="btn-primary flex-1">Register</Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Hero */}
      <section id="home" className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-2 md:py-24">
        <div className="animate-fadeUp space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-pinkpastel/60 px-4 py-1.5 text-xs font-medium text-dustypink">
            <Sparkles className="h-3.5 w-3.5" /> Platform belajar berbasis AI
          </span>
          <h1 className="text-4xl font-bold leading-tight text-[#4a4a4a] md:text-5xl">
            Belajar Lebih Cerdas, <span className="text-dustypink">Bukan Lebih Lama!</span>
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-monkeygrey">
            Ubah dokumen PDF menjadi rangkuman, kuis interaktif, dan flashcards secara otomatis
            dengan bantuan AI.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to={user ? '/dashboard' : '/register'} className="btn-primary">
              Mulai Belajar <Sparkles className="h-4 w-4" />
            </Link>
            <a href="#fitur" className="btn-secondary">Lihat Fitur</a>
          </div>
          <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-monkeygrey">
            <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-dustypink" /> Gratis digunakan</span>
            <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-dustypink" /> Mendukung OCR</span>
            <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-dustypink" /> Bahasa Indonesia</span>
          </div>
        </div>
        <div className="animate-fadeUp"><LaptopIllustration /></div>
      </section>

      {/* Features */}
      <section id="fitur" className="border-y border-pinkpastel/60 bg-white py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-10 text-center">
            <h2 className="section-title">Fitur Unggulan</h2>
            <p className="mt-2 text-sm text-monkeygrey">Semua yang Anda butuhkan untuk belajar dari satu dokumen PDF.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card-base transition hover:-translate-y-1 hover:shadow-soft">
                <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-pinkpastel/60 text-dustypink">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-semibold text-[#4a4a4a]">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-monkeygrey">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:py-20">
        <div className="mb-10 text-center">
          <h2 className="section-title">Cara Kerja StudyBuddy</h2>
          <p className="mt-2 text-sm text-monkeygrey">Tiga langkah sederhana dari PDF menjadi sesi belajar.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="card-base animate-fadeUp text-center">
              <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-dustypink text-white">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="font-semibold text-[#4a4a4a]">{title}</h3>
              <p className="mt-1.5 text-sm text-monkeygrey">{text}</p>
              {i < steps.length - 1 && null}
            </div>
          ))}
        </div>
      </section>

      {/* Tentang */}
      <section id="tentang" className="border-t border-pinkpastel/60 bg-white py-16">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <h2 className="section-title">Tentang StudyBuddy</h2>
          <p className="mt-3 text-sm leading-relaxed text-monkeygrey">
            StudyBuddy adalah platform belajar berbasis Artificial Intelligence untuk mahasiswa dan
            pelajar Indonesia. Kami membantu Anda memahami materi lebih cepat dengan mengubah
            dokumen PDF menjadi rangkuman, kuis interaktif, dan flashcards secara otomatis, lengkap
            dengan riwayat belajar untuk memantau progres.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#f9e8ee] py-10">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-dustypink text-white">
                <GraduationCap className="h-4 w-4" />
              </span>
              <span className="font-semibold text-[#4a4a4a]">StudyBuddy</span>
            </div>
            <p className="mt-3 text-sm text-monkeygrey">
              Belajar lebih cerdas dengan bantuan AI. Dari PDF langsung menjadi rangkuman, kuis, dan
              flashcards.
            </p>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold text-[#4a4a4a]">Navigasi</h4>
            <ul className="space-y-2 text-sm text-monkeygrey">
              <li><a href="#home" className="hover:text-dustypink">Home</a></li>
              <li><a href="#fitur" className="hover:text-dustypink">Fitur</a></li>
              <li><a href="#tentang" className="hover:text-dustypink">Tentang</a></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold text-[#4a4a4a]">Mulai Sekarang</h4>
            <p className="text-sm text-monkeygrey">Buat akun gratis dan unggah PDF pertama Anda.</p>
            <Link to="/register" className="btn-primary mt-4">Daftar Gratis</Link>
          </div>
        </div>
        <p className="mt-8 text-center text-xs text-monkeygrey/80">
          © {new Date().getFullYear()} StudyBuddy. Dibuat untuk pembelajaran yang lebih efektif.
        </p>
      </footer>
    </div>
  );
}
