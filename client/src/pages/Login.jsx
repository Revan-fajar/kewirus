import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GraduationCap, Mail, Lock, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiError } from '../lib/api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form.email, form.password);
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (err) {
      setError(apiError(err, 'Login gagal.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-softbg px-4 py-10">
      <div className="card-base w-full max-w-md animate-fadeUp">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-dustypink text-white">
            <GraduationCap className="h-6 w-6" />
          </span>
          <h1 className="text-xl font-semibold text-[#4a4a4a]">Selamat datang kembali</h1>
          <p className="text-sm text-monkeygrey">Masuk untuk melanjutkan belajar bersama StudyBuddy.</p>
        </div>
        {error && (
          <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            {error}
          </p>
        )}
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-monkeygrey/50" />
            <input
              type="email"
              required
              placeholder="Email"
              className="input-field pl-10"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-monkeygrey/50" />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Password (min. 8 karakter)"
              className="input-field pl-10"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full">
            <LogIn className="h-4 w-4" /> {busy ? 'Memproses...' : 'Login'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-monkeygrey">
          Belum punya akun?{' '}
          <Link to="/register" className="font-medium text-dustypink hover:underline">
            Daftar sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}
