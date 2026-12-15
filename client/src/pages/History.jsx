import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History as HistoryIcon, Trophy, FileStack, RotateCcw, Layers, BookOpenText, ListChecks } from 'lucide-react';
import api, { apiError } from '../lib/api';
import { EmptyState, ErrorBanner, PageLoader, StatusBadge, formatDate } from '../components/Shared.jsx';

export default function History() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/history')
      .then((res) => setData(res.data))
      .catch((err) => setError(apiError(err)));
  }, []);

  if (error) return <ErrorBanner message={error} />;
  if (!data) return <PageLoader label="Memuat riwayat belajar..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-[#4a4a4a]">Study History</h1>
        <p className="mt-1 text-sm text-monkeygrey">
          Riwayat kuis yang dikerjakan dan dokumen yang pernah diproses.
        </p>
      </div>

      <section className="card-base">
        <h2 className="mb-4 flex items-center gap-2 font-semibold text-[#4a4a4a]">
          <Trophy className="h-[18px] w-[18px] text-dustypink" /> Hasil Kuis
        </h2>
        {data.quizResults.length === 0 ? (
          <EmptyState
            icon="quiz"
            title="Belum ada kuis yang dikerjakan"
            description="Kerjakan Smart Quiz untuk melihat progres nilai Anda di sini."
            action={<Link to="/quiz" className="btn-primary mt-2">Buat Kuis</Link>}
          />
        ) : (
          <ul className="space-y-3">
            {data.quizResults.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-softbg px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#4a4a4a]">{r.quizTitle}</p>
                  <p className="text-xs text-monkeygrey">
                    {r.documentName || '-'} • {formatDate(r.completedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-dustypink px-3 py-1 text-xs font-semibold text-white">
                    Skor {r.score}
                  </span>
                  <Link to={`/quiz?quiz=${r.quizId}`} className="btn-secondary !px-3.5 !py-1.5 text-xs">
                    <RotateCcw className="h-3.5 w-3.5" /> Ulangi
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card-base">
        <h2 className="mb-4 flex items-center gap-2 font-semibold text-[#4a4a4a]">
          <FileStack className="h-[18px] w-[18px] text-dustypink" /> Dokumen yang Telah Diproses
        </h2>
        {data.documentHistory.length === 0 ? (
          <EmptyState title="Belum ada dokumen" description="Unggah PDF untuk mulai membangun riwayat belajar." />
        ) : (
          <ul className="space-y-3">
            {data.documentHistory.map((d) => (
              <li
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-softbg px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#4a4a4a]">{d.fileName}</p>
                  <p className="text-xs text-monkeygrey">{formatDate(d.createdAt)}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-monkeygrey">
                    <span className="flex items-center gap-1"><BookOpenText className="h-3.5 w-3.5 text-dustypink" /> {d.summaryCount} rangkuman</span>
                    <span className="flex items-center gap-1"><ListChecks className="h-3.5 w-3.5 text-dustypink" /> {d.quizCount} kuis</span>
                    <span className="flex items-center gap-1"><Layers className="h-3.5 w-3.5 text-dustypink" /> {d.flashcardCount} kartu</span>
                  </div>
                </div>
                <StatusBadge status={d.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
