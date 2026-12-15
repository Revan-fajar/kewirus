import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  BookOpenText,
  ListChecks,
  Gauge,
  UploadCloud,
  Activity,
  FileStack,
} from 'lucide-react';
import api, { apiError } from '../lib/api';
import { useAuth } from '../context/AuthContext.jsx';
import { PageLoader, StatusBadge, ErrorBanner, formatDate } from '../components/Shared.jsx';

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="card-base animate-fadeUp transition hover:-translate-y-0.5 hover:shadow-soft">
      <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-pinkpastel/60 text-dustypink">
        <Icon className="h-5 w-5" />
      </span>
      <p className="text-2xl font-semibold text-[#4a4a4a]">{value}</p>
      <p className="text-xs text-monkeygrey">{label}</p>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/documents/stats')
      .then((res) => setStats(res.data))
      .catch((err) => setError(apiError(err)));
  }, []);

  if (error) return <ErrorBanner message={error} />;
  if (!stats) return <PageLoader label="Memuat dashboard..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#4a4a4a]">
            Halo, {user?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="mt-1 text-sm text-monkeygrey">
            Berikut ringkasan aktivitas belajar Anda hari ini.
          </p>
        </div>
        <Link to="/upload" className="btn-primary">
          <UploadCloud className="h-4 w-4" /> Upload PDF
        </Link>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={FileStack} label="Total dokumen diunggah" value={stats.totalDocuments} />
        <StatCard icon={BookOpenText} label="Total rangkuman dibuat" value={stats.totalSummaries} />
        <StatCard icon={ListChecks} label="Total kuis dikerjakan" value={stats.totalQuizzesTaken} />
        <StatCard
          icon={Gauge}
          label="Rata-rata nilai kuis"
          value={stats.totalQuizzesTaken ? `${stats.averageScore}` : '—'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card-base">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-[#4a4a4a]">
            <FileText className="h-[18px] w-[18px] text-dustypink" /> Dokumen Terbaru
          </h2>
          {stats.recentDocuments.length === 0 ? (
            <p className="text-sm text-monkeygrey">
              Belum ada dokumen. Mulai dengan mengunggah PDF pertama Anda.
            </p>
          ) : (
            <ul className="divide-y divide-pinkpastel/60">
              {stats.recentDocuments.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#4a4a4a]">{d.fileName}</p>
                    <p className="text-xs text-monkeygrey">{formatDate(d.createdAt)}</p>
                  </div>
                  <StatusBadge status={d.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card-base">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-[#4a4a4a]">
            <Activity className="h-[18px] w-[18px] text-dustypink" /> Aktivitas Belajar Terbaru
          </h2>
          {stats.activities.length === 0 ? (
            <p className="text-sm text-monkeygrey">Belum ada aktivitas belajar tercatat.</p>
          ) : (
            <ul className="space-y-3">
              {stats.activities.map((a, i) => (
                <li key={i} className="flex items-start gap-3 rounded-xl bg-softbg px-3 py-2.5">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-dustypink" />
                  <div>
                    <p className="text-sm text-[#4a4a4a]">{a.label}</p>
                    <p className="text-xs text-monkeygrey">{formatDate(a.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
