import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UploadCloud,
  FolderOpen,
  BookOpenText,
  ListChecks,
  Layers,
  History,
  Settings,
  LogOut,
  Menu,
  X,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const menu = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/upload', label: 'Upload PDF', icon: UploadCloud },
  { to: '/documents', label: 'My Documents', icon: FolderOpen },
  { to: '/summary', label: 'AI Summary', icon: BookOpenText },
  { to: '/quiz', label: 'Smart Quiz', icon: ListChecks },
  { to: '/flashcards', label: 'Flashcards', icon: Layers },
  { to: '/history', label: 'Study History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/');
  }

  const sidebar = (
    <div className="flex h-full w-64 flex-col border-r border-pinkpastel/70 bg-white">
      <div className="flex items-center gap-2 px-6 py-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-dustypink text-white">
          <GraduationCap className="h-5 w-5" />
        </span>
        <span className="text-lg font-semibold text-[#4a4a4a]">
          Study<span className="text-dustypink">Buddy</span>
        </span>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {menu.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-pinkpastel/60 text-dustypink'
                  : 'text-monkeygrey hover:bg-pinkpastel/30 hover:text-dustypink'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </NavLink>
        ))}
      </nav>
      <button
        onClick={handleLogout}
        className="mx-3 mb-6 flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-monkeygrey transition hover:bg-rose-50 hover:text-rose-600"
      >
        <LogOut className="h-[18px] w-[18px]" />
        Logout
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-softbg">
      <aside className="hidden md:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 h-full animate-fadeUp">{sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-pinkpastel/70 bg-white px-4 py-3 md:px-8">
          <button
            className="btn-ghost md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Buka menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <p className="text-sm text-monkeygrey">
            Halo, <span className="font-semibold text-dustypink">{user?.name}</span> 👋
          </p>
          <span className="rounded-full bg-pinkpastel/60 px-3 py-1 text-xs font-medium text-dustypink">
            Belajar dengan AI
          </span>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
