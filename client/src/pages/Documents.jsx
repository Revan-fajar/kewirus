import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Trash2,
  BookOpenText,
  ListChecks,
  Layers,
  RefreshCw,
  Download,
} from 'lucide-react';
import api, { apiError } from '../lib/api';
import {
  StatusBadge,
  EmptyState,
  ErrorBanner,
  formatBytes,
  formatDate,
} from '../components/Shared.jsx';

export default function Documents() {
  const [documents, setDocuments] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    try {
      const res = await api.get('/documents');
      setDocuments(res.data.documents);
    } catch (err) {
      setError(apiError(err));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(doc) {
    if (!window.confirm(`Hapus dokumen "${doc.fileName}" beserta rangkuman, kuis, dan flashcards terkait?`)) {
      return;
    }
    try {
      await api.delete(`/documents/${doc.id}`);
      setDocuments((docs) => docs.filter((d) => d.id !== doc.id));
    } catch (err) {
      setError(apiError(err));
    }
  }

  async function retry(doc) {
    try {
      await api.post(`/documents/${doc.id}/process`);
      load();
    } catch (err) {
      setError(apiError(err));
    }
  }

  async function download(doc) {
    try {
      const res = await api.get(`/documents/${doc.id}/file`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(apiError(err, 'Gagal mengunduh dokumen.'));
    }
  }

  if (!documents) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#4a4a4a]">My Documents</h1>
          <p className="mt-1 text-sm text-monkeygrey">
            Semua dokumen yang pernah Anda unggah beserta status prosesnya.
          </p>
        </div>
        <Link to="/upload" className="btn-primary">+ Upload PDF Baru</Link>
      </div>

      <ErrorBanner message={error} />

      {documents.length === 0 ? (
        <EmptyState
          title="Belum ada dokumen"
          description="Unggah PDF pertama Anda untuk mulai membuat rangkuman, kuis, dan flashcards."
          action={<Link to="/upload" className="btn-primary mt-2">Upload PDF</Link>}
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {documents.map((d) => (
            <li key={d.id} className="card-base animate-fadeUp space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pinkpastel/60 text-dustypink">
                    <FileText className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#4a4a4a]" title={d.fileName}>
                      {d.fileName}
                    </p>
                    <p className="text-xs text-monkeygrey">
                      {formatBytes(d.fileSize)} • {formatDate(d.createdAt)}
                    </p>
                    <p className="mt-1"><StatusBadge status={d.status} /></p>
                    {d.status === 'failed' && d.statusMessage && (
                      <p className="mt-1 text-xs text-rose-600">{d.statusMessage}</p>
                    )}
                  </div>
                </div>
                <button
                  className="btn-ghost"
                  title="Unduh file PDF"
                  onClick={() => download(d)}
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {d.status === 'ready' ? (
                  <>
                    <Link to={`/summary?doc=${d.id}`} className="btn-secondary !px-3.5 !py-1.5 text-xs">
                      <BookOpenText className="h-3.5 w-3.5" /> Rangkuman
                    </Link>
                    <Link to={`/quiz?doc=${d.id}`} className="btn-secondary !px-3.5 !py-1.5 text-xs">
                      <ListChecks className="h-3.5 w-3.5" /> Kuis
                    </Link>
                    <Link to={`/flashcards?doc=${d.id}`} className="btn-secondary !px-3.5 !py-1.5 text-xs">
                      <Layers className="h-3.5 w-3.5" /> Flashcards
                    </Link>
                  </>
                ) : d.status === 'failed' ? (
                  <button className="btn-secondary !px-3.5 !py-1.5 text-xs" onClick={() => retry(d)}>
                    <RefreshCw className="h-3.5 w-3.5" /> Proses Ulang
                  </button>
                ) : (
                  <span className="text-xs text-monkeygrey">Dokumen sedang diproses...</span>
                )}
                <button
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100"
                  onClick={() => remove(d)}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
