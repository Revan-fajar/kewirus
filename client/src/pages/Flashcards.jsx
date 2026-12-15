import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Layers, Sparkles, ChevronLeft, ChevronRight, Shuffle, RefreshCw, RotateCcw } from 'lucide-react';
import api, { apiError } from '../lib/api';
import DocumentPicker from '../components/DocumentPicker';
import { AiWorking, EmptyState, ErrorBanner } from '../components/Shared.jsx';

export default function Flashcards() {
  const [params] = useSearchParams();
  const [docId, setDocId] = useState(params.get('doc') ? Number(params.get('doc')) : null);
  const [count, setCount] = useState(10);
  const [cards, setCards] = useState(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadCards(id) {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get(`/documents/${id}/flashcards`);
      setCards(res.data.flashcards);
      setIndex(0);
      setFlipped(false);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setCards(null);
    setError('');
    loadCards(docId);
  }, [docId]);

  async function generate() {
    if (!docId) return;
    setGenerating(true);
    setError('');
    try {
      const res = await api.post(`/documents/${docId}/flashcards`, { count });
      setCards(res.data.flashcards);
      setIndex(0);
      setFlipped(false);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setGenerating(false);
    }
  }

  function shuffle() {
    setCards((prev) => {
      if (!prev) return prev;
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
    setIndex(0);
    setFlipped(false);
  }

  function go(delta) {
    setFlipped(false);
    setIndex((i) => Math.min(Math.max(i + delta, 0), (cards?.length || 1) - 1));
  }

  const card = cards && cards[index];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#4a4a4a]">Flashcards</h1>
        <p className="mt-1 text-sm text-monkeygrey">
          Kartu belajar otomatis dari dokumen Anda. Klik kartu untuk melihat jawabannya.
        </p>
      </div>

      <div className="card-base space-y-4">
        <DocumentPicker value={docId} onChange={setDocId} />
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[#4a4a4a]">Jumlah kartu</label>
            <select
              className="input-field !w-36"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              {[5, 10, 15, 20].map((c) => (
                <option key={c} value={c}>{c} kartu</option>
              ))}
            </select>
          </div>
          <button className="btn-primary" onClick={generate} disabled={!docId || generating}>
            {generating ? <Sparkles className="h-4 w-4 animate-pulse" /> : cards ? <RefreshCw className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            {generating ? 'Membuat kartu...' : cards ? 'Buat Ulang Kartu' : 'Buat Flashcards'}
          </button>
        </div>
      </div>

      <ErrorBanner message={error} />
      {generating && <AiWorking label="AI sedang membuat flashcards dari dokumen Anda..." />}
      {loading && <p className="text-center text-sm text-monkeygrey">Memuat kartu...</p>}

      {!generating && !loading && cards && cards.length === 0 && (
        <EmptyState
          icon="summary"
          title="Belum ada flashcards"
          description="Klik Buat Flashcards untuk membuat kartu belajar dari dokumen terpilih."
        />
      )}

      {!generating && !loading && card && (
        <div className="mx-auto max-w-xl space-y-5">
          <div className="flex items-center justify-center gap-3 text-sm text-monkeygrey">
            <Layers className="h-4 w-4 text-dustypink" />
            Kartu {index + 1} dari {cards.length}
          </div>

          <div
            className="[perspective:1200px] cursor-pointer select-none"
            onClick={() => setFlipped((f) => !f)}
          >
            <div
              className={`relative h-72 w-full transition-transform duration-500 [transform-style:preserve-3d] ${
                flipped ? '[transform:rotateY(180deg)]' : ''
              }`}
            >
              {/* Front */}
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl bg-white p-8 text-center shadow-card [backface-visibility:hidden]">
                <span className="rounded-full bg-pinkpastel/60 px-3 py-1 text-xs font-semibold text-dustypink">
                  PERTANYAAN
                </span>
                <p className="text-lg font-medium leading-relaxed text-[#4a4a4a]">{card.question}</p>
                <p className="absolute bottom-4 text-xs text-monkeygrey/60">Klik untuk melihat jawaban</p>
              </div>
              {/* Back */}
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl bg-dustypink p-8 text-center text-white shadow-soft [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">JAWABAN</span>
                <p className="text-base font-medium leading-relaxed">{card.answer}</p>
                <p className="absolute bottom-4 text-xs text-white/70">Klik untuk kembali ke pertanyaan</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button className="btn-secondary" onClick={() => go(-1)} disabled={index === 0}>
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button className="btn-secondary" onClick={() => setFlipped((f) => !f)}>
              <RotateCcw className="h-4 w-4" /> Balik Kartu
            </button>
            <button className="btn-secondary" onClick={shuffle}>
              <Shuffle className="h-4 w-4" /> Shuffle
            </button>
            <button className="btn-secondary" onClick={() => go(1)} disabled={index === cards.length - 1}>
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
