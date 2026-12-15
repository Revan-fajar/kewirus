import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ListChecks,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Trophy,
} from 'lucide-react';
import api, { apiError } from '../lib/api';
import DocumentPicker from '../components/DocumentPicker';
import {
  AiWorking,
  EmptyState,
  ErrorBanner,
  PageLoader,
  formatDate,
} from '../components/Shared.jsx';

const COUNT_OPTIONS = [5, 10, 15, 20];

export default function Quiz() {
  const [params] = useSearchParams();
  const [docId, setDocId] = useState(params.get('doc') ? Number(params.get('doc')) : null);
  const [count, setCount] = useState(5);
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [details, setDetails] = useState(null);
  const [previous, setPrevious] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadPrevious = useCallback((id) => {
    if (!id) return;
    api
      .get(`/documents/${id}/quizzes`)
      .then((res) => setPrevious(res.data.quizzes))
      .catch(() => {});
  }, []);

  const openQuiz = useCallback(async (quizId) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/quizzes/${quizId}`);
      setQuiz(res.data.quiz);
      setAnswers({});
      setResult(null);
      setDetails(null);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const quizParam = params.get('quiz');
    if (quizParam) openQuiz(Number(quizParam));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadPrevious(docId);
    setQuiz(null);
    setResult(null);
    setDetails(null);
  }, [docId, loadPrevious]);

  async function generate() {
    if (!docId) return;
    setGenerating(true);
    setError('');
    try {
      const res = await api.post(`/documents/${docId}/quiz`, { count });
      setQuiz(res.data.quiz);
      setAnswers({});
      setResult(null);
      setDetails(null);
      loadPrevious(docId);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setGenerating(false);
    }
  }

  function setAnswer(questionId, value) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  async function submit() {
    if (!quiz) return;
    const payload = {
      answers: quiz.questions.map((q) => ({ questionId: q.id, answer: answers[q.id] || '' })),
    };
    try {
      const res = await api.post(`/quizzes/${quiz.id}/submit`, payload);
      setResult(res.data.result);
      setDetails(res.data.details);
      loadPrevious(docId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(apiError(err));
    }
  }

  const allAnswered = quiz && quiz.questions.every((q) => (answers[q.id] || '').toString().trim() !== '');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#4a4a4a]">Smart Quiz</h1>
        <p className="mt-1 text-sm text-monkeygrey">
          Soal pilihan ganda, benar-salah, dan pertanyaan singkat dibuat AI dari isi dokumen Anda.
        </p>
      </div>

      <ErrorBanner message={error} />

      {/* Setup */}
      {!quiz && !generating && !loading && (
        <div className="card-base space-y-5">
          <DocumentPicker value={docId} onChange={setDocId} />
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[#4a4a4a]">Jumlah soal</label>
            <div className="flex flex-wrap gap-2">
              {COUNT_OPTIONS.map((c) => (
                <button
                  key={c}
                  onClick={() => setCount(c)}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                    count === c
                      ? 'bg-dustypink text-white'
                      : 'border border-pinkpastel bg-white text-monkeygrey hover:bg-pinkpastel/40'
                  }`}
                >
                  {c} soal
                </button>
              ))}
            </div>
          </div>
          <button className="btn-primary" onClick={generate} disabled={!docId}>
            <Sparkles className="h-4 w-4" /> Buat Kuis
          </button>

          {previous.length > 0 && (
            <div className="border-t border-pinkpastel/70 pt-4">
              <p className="mb-2 text-sm font-medium text-[#4a4a4a]">Kuis sebelumnya untuk dokumen ini</p>
              <ul className="space-y-2">
                {previous.map((q) => (
                  <li
                    key={q.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-softbg px-4 py-2.5"
                  >
                    <div>
                      <p className="text-sm text-[#4a4a4a]">{q.title} ({q.totalQuestions} soal)</p>
                      <p className="text-xs text-monkeygrey">
                        {formatDate(q.createdAt)}
                        {q.lastScore !== null ? ` • skor terakhir ${q.lastScore}` : ' • belum dikerjakan'}
                      </p>
                    </div>
                    <button className="btn-secondary !px-4 !py-1.5 text-xs" onClick={() => openQuiz(q.id)}>
                      <RotateCcw className="h-3.5 w-3.5" /> Kerjakan
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {generating && <AiWorking label="AI sedang menyusun soal dari dokumen Anda..." />}
      {loading && <PageLoader label="Memuat kuis..." />}

      {/* Results */}
      {result && details && (
        <div className="space-y-5">
          <div className="card-base animate-fadeUp flex flex-col items-center gap-3 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-pinkpastel/60 text-dustypink">
              <Trophy className="h-6 w-6" />
            </span>
            <p className="text-3xl font-semibold text-[#4a4a4a]">{result.score}</p>
            <p className="text-sm text-monkeygrey">
              Skor kuis • {result.correct} benar dari {result.total} soal
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                className="btn-secondary"
                onClick={() => {
                  setAnswers({});
                  setResult(null);
                  setDetails(null);
                }}
              >
                <RotateCcw className="h-4 w-4" /> Ulangi Kuis Ini
              </button>
              <button className="btn-primary" onClick={() => setQuiz(null)}>
                <Sparkles className="h-4 w-4" /> Buat Kuis Baru
              </button>
              <Link to="/history" className="btn-ghost">Lihat Riwayat</Link>
            </div>
          </div>

          <div className="space-y-4">
            {details.map((q, i) => (
              <div
                key={q.id}
                className={`card-base animate-fadeUp border-l-4 ${
                  q.isCorrect ? 'border-l-emerald-400' : 'border-l-rose-400'
                }`}
              >
                <div className="mb-2 flex items-center gap-2">
                  {q.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-rose-500" />
                  )}
                  <p className="text-sm font-semibold text-[#4a4a4a]">
                    Soal {i + 1} • {q.type === 'mc' ? 'Pilihan Ganda' : q.type === 'true_false' ? 'Benar / Salah' : 'Pertanyaan Singkat'}
                  </p>
                </div>
                <p className="text-sm text-[#4a4a4a]">{q.question}</p>
                <div className="mt-3 space-y-1 text-sm">
                  <p className="text-monkeygrey">
                    Jawaban Anda: <span className={q.isCorrect ? 'text-emerald-600' : 'text-rose-600'}>{q.userAnswer || '(tidak dijawab)'}</span>
                  </p>
                  {!q.isCorrect && (
                    <p className="text-monkeygrey">
                      Jawaban benar: <span className="font-medium text-emerald-600">{q.correctAnswer}</span>
                    </p>
                  )}
                  {q.explanation && (
                    <p className="rounded-xl bg-softbg px-3 py-2 text-xs text-monkeygrey">
                      <span className="font-semibold">Penjelasan: </span>
                      {q.explanation}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Taking quiz */}
      {quiz && !result && (
        <div className="space-y-5">
          <div className="card-base flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-semibold text-[#4a4a4a]">
                <ListChecks className="h-5 w-5 text-dustypink" /> {quiz.title}
              </h2>
              <p className="text-xs text-monkeygrey">{quiz.totalQuestions} soal • dibuat {formatDate(quiz.createdAt)}</p>
            </div>
            <button className="btn-ghost" onClick={() => setQuiz(null)}>
              <ArrowLeft className="h-4 w-4" /> Kembali
            </button>
          </div>

          {quiz.questions.map((q, i) => (
            <div key={q.id} className="card-base animate-fadeUp space-y-3">
              <p className="text-sm font-semibold text-[#4a4a4a]">
                {i + 1}. {q.question}
              </p>
              {q.type === 'short' ? (
                <input
                  className="input-field"
                  placeholder="Tulis jawaban singkat Anda..."
                  value={answers[q.id] || ''}
                  onChange={(e) => setAnswer(q.id, e.target.value)}
                />
              ) : (
                <div className="space-y-2">
                  {q.options.map((opt, j) => {
                    const selected = answers[q.id] === opt;
                    return (
                      <button
                        key={j}
                        onClick={() => setAnswer(q.id, opt)}
                        className={`flex w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition ${
                          selected
                            ? 'border-dustypink bg-pinkpastel/50 text-dustypink font-medium'
                            : 'border-pinkpastel bg-white text-monkeygrey hover:bg-pinkpastel/25'
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            selected ? 'border-dustypink bg-dustypink' : 'border-monkeygrey/40'
                          }`}
                        />
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}

          <button className="btn-primary w-full md:w-auto" onClick={submit} disabled={!allAnswered}>
            Kumpulkan Jawaban
          </button>
          {!allAnswered && (
            <p className="text-xs text-monkeygrey">Jawab semua soal terlebih dahulu untuk mengumpulkan jawaban.</p>
          )}
        </div>
      )}
    </div>
  );
}
