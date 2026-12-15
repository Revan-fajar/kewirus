import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, Copy, Download, RefreshCw, BookOpenText, CheckCircle2 } from 'lucide-react';
import api, { apiError } from '../lib/api';
import DocumentPicker from '../components/DocumentPicker';
import { AiWorking, EmptyState, ErrorBanner, PageLoader, formatDate } from '../components/Shared.jsx';

export default function Summary() {
  const [params] = useSearchParams();
  const [docId, setDocId] = useState(params.get('doc') ? Number(params.get('doc')) : null);
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const loadSummary = useCallback(
    (id) => {
      if (!id) return;
      setLoadingSummary(true);
      setError('');
      api
        .get(`/documents/${id}/summary`)
        .then((res) => setSummary(res.data.summary))
        .catch((err) => setError(apiError(err)))
        .finally(() => setLoadingSummary(false));
    },
    []
  );

  useEffect(() => {
    setSummary(null);
    loadSummary(docId);
  }, [docId, loadSummary]);

  function summaryToText(s) {
    if (!s) return '';
    const lines = [s.title, ''];
    (s.sections || []).forEach((sec) => {
      lines.push(sec.heading, ...((sec.points || []).map((p) => `- ${p}`)), '');
    });
    return lines.join('\n');
  }

  async function generate() {
    if (!docId) return;
    setGenerating(true);
    setError('');
    try {
      const res = await api.post(`/documents/${docId}/summary`);
      setSummary(res.data.summary);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setGenerating(false);
    }
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summaryToText(summary));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Gagal menyalin rangkuman.');
    }
  }

  function downloadSummary() {
    const blob = new Blob([summaryToText(summary)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rangkuman-studybuddy.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#4a4a4a]">AI Summary</h1>
        <p className="mt-1 text-sm text-monkeygrey">
          Rangkuman otomatis dari isi dokumen PDF Anda, disusun per bagian dengan poin penting.
        </p>
      </div>

      <div className="card-base space-y-4">
        <DocumentPicker value={docId} onChange={setDocId} />
        <div className="flex flex-wrap gap-3">
          <button className="btn-primary" onClick={generate} disabled={!docId || generating}>
            {generating ? (
              <>
                <Sparkles className="h-4 w-4 animate-pulse" /> Membuat rangkuman...
              </>
            ) : summary ? (
              <>
                <RefreshCw className="h-4 w-4" /> Regenerate Summary
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Buat Rangkuman
              </>
            )}
          </button>
          {summary && (
            <>
              <button className="btn-secondary" onClick={copySummary}>
                {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Tersalin!' : 'Copy'}
              </button>
              <button className="btn-secondary" onClick={downloadSummary}>
                <Download className="h-4 w-4" /> Download (.txt)
              </button>
            </>
          )}
        </div>
      </div>

      <ErrorBanner message={error} />

      {generating && <AiWorking label="AI sedang membaca dan merangkum dokumen Anda..." />}

      {!generating && loadingSummary && <PageLoader label="Memuat rangkuman..." />}

      {!generating && !loadingSummary && summary && (
        <article className="card-base animate-fadeUp space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pinkpastel/70 pb-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-[#4a4a4a]">
              <BookOpenText className="h-5 w-5 text-dustypink" /> {summary.title}
            </h2>
            <p className="text-xs text-monkeygrey">Dibuat {formatDate(summary.createdAt)}</p>
          </div>
          {(summary.sections || []).map((sec, i) => (
            <section key={i} className="rounded-xl bg-softbg p-5">
              <h3 className="mb-3 font-semibold text-dustypink">{sec.heading}</h3>
              <ul className="space-y-2">
                {(sec.points || []).map((p, j) => (
                  <li key={j} className="flex items-start gap-2 text-sm text-[#4a4a4a]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-dustypink" />
                    {p}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </article>
      )}

      {!generating && !loadingSummary && !summary && !error && (
        <EmptyState
          icon="summary"
          title="Belum ada rangkuman"
          description="Pilih dokumen lalu klik Buat Rangkuman. AI akan menyusun ringkasan materi dari isi PDF Anda."
        />
      )}
    </div>
  );
}
