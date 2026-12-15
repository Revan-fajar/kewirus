import { useEffect, useState } from 'react';
import { Settings as SettingsIcon, User, Lock, Save, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api, { apiError } from '../lib/api';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorBanner, SuccessBanner, formatDate } from '../components/Shared.jsx';

export default function Settings() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [aiConfigured, setAiConfigured] = useState(null);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  useEffect(() => {
    api
      .get('/settings')
      .then((res) => setAiConfigured(res.data.ai.configured))
      .catch(() => setAiConfigured(false));
  }, []);

  async function saveProfile(e) {
    e.preventDefault();
    setProfileErr('');
    setProfileMsg('');
    try {
      const res = await api.put('/settings/profile', { name });
      setProfileMsg('Profil berhasil diperbarui.');
      setName(res.data.user.name);
    } catch (err) {
      setProfileErr(apiError(err));
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setPwErr('');
    setPwMsg('');
    if (pw.newPassword !== pw.confirm) {
      setPwErr('Konfirmasi password baru tidak cocok.');
      return;
    }
    try {
      const res = await api.put('/settings/password', {
        currentPassword: pw.currentPassword,
        newPassword: pw.newPassword,
      });
      setPwMsg(res.data.message);
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setPwErr(apiError(err));
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-[#4a4a4a]">Settings</h1>
        <p className="mt-1 text-sm text-monkeygrey">Kelola profil, keamanan akun, dan status layanan AI.</p>
      </div>

      {aiConfigured === false && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Layanan AI belum dikonfigurasi. Tambahkan <code>GEMINI_API_KEY</code> atau{' '}
            <code>OPENAI_API_KEY</code> pada file <code>server/.env</code>, lalu restart server untuk
            mengaktifkan fitur AI Summary, Smart Quiz, dan Flashcards.
          </p>
        </div>
      )}
      {aiConfigured === true && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <Sparkles className="h-4 w-4" /> Layanan AI aktif dan siap digunakan.
        </div>
      )}

      <section className="card-base space-y-4">
        <h2 className="flex items-center gap-2 font-semibold text-[#4a4a4a]">
          <User className="h-[18px] w-[18px] text-dustypink" /> Profil
        </h2>
        <div className="rounded-xl bg-softbg px-4 py-3 text-sm text-monkeygrey">
          Email: <span className="font-medium text-[#4a4a4a]">{user?.email}</span>
          <br />
          Bergabung: {formatDate(user?.createdAt)}
        </div>
        <ErrorBanner message={profileErr} />
        <SuccessBanner message={profileMsg} />
        <form onSubmit={saveProfile} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-[#4a4a4a]">Nama</label>
            <input
              className="input-field mt-1.5"
              value={name}
              minLength={2}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <button className="btn-primary">
            <Save className="h-4 w-4" /> Simpan Profil
          </button>
        </form>
      </section>

      <section className="card-base space-y-4">
        <h2 className="flex items-center gap-2 font-semibold text-[#4a4a4a]">
          <Lock className="h-[18px] w-[18px] text-dustypink" /> Ganti Password
        </h2>
        <ErrorBanner message={pwErr} />
        <SuccessBanner message={pwMsg} />
        <form onSubmit={savePassword} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-[#4a4a4a]">Password saat ini</label>
            <input
              type="password"
              className="input-field mt-1.5"
              value={pw.currentPassword}
              required
              onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-[#4a4a4a]">Password baru (min. 8 karakter)</label>
            <input
              type="password"
              className="input-field mt-1.5"
              minLength={8}
              required
              value={pw.newPassword}
              onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-[#4a4a4a]">Konfirmasi password baru</label>
            <input
              type="password"
              className="input-field mt-1.5"
              required
              value={pw.confirm}
              onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
            />
          </div>
          <button className="btn-primary">
            <CheckCircle2 className="h-4 w-4" /> Perbarui Password
          </button>
        </form>
      </section>
    </div>
  );
}
