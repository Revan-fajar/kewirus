// AI service: calls a Large Language Model through an API.
// API keys are only read from environment variables on the server,
// never exposed to the frontend.

const MAX_TEXT_CHARS = 15000;

function status() {
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const configured =
    provider === 'openai'
      ? Boolean(process.env.OPENAI_API_KEY)
      : Boolean(process.env.GEMINI_API_KEY);
  return {
    configured,
    provider: configured ? provider : null,
    message: configured
      ? 'Layanan AI aktif.'
      : 'Layanan AI belum dikonfigurasi. Tambahkan GEMINI_API_KEY atau OPENAI_API_KEY di file server/.env lalu restart server.',
  };
}

function ensureConfigured() {
  const s = status();
  if (!s.configured) {
    const err = new Error(s.message);
    err.status = 503;
    throw err;
  }
}

function clipText(text) {
  const clean = String(text || '').trim();
  return clean.length > MAX_TEXT_CHARS ? clean.slice(0, MAX_TEXT_CHARS) : clean;
}

async function callLLM(prompt) {
  ensureConfigured();
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  let raw;
  if (provider === 'openai') {
    raw = await callOpenAI(prompt);
  } else {
    raw = await callGemini(prompt);
  }
  return parseJson(raw);
}

async function callGemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

  // Keys starting with "AQ." are OAuth2 access tokens — sent as Bearer header.
  // Keys starting with "AIza" are API keys — sent as ?key= query param.
  const isOAuthToken = key.startsWith('AQ.');
  const url = isOAuthToken
    ? `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
    : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;

  const headers = { 'Content-Type': 'application/json' };
  if (isOAuthToken) headers['Authorization'] = `Bearer ${key}`;

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gemini API error ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = await res.json();
  const parts = data.candidates?.[0]?.content?.parts || [];
  return parts.map((p) => p.text || '').join('');
}

async function callOpenAI(prompt) {
  const base = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const res = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`AI API error ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

function parseJson(raw) {
  let text = String(raw || '').trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) text = fence[1].trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('AI mengembalikan format yang tidak dapat dibaca.');
  return JSON.parse(text.slice(start, end + 1));
}

async function generateSummary(extractedText) {
  const content = clipText(extractedText);
  if (!content) throw new Error('Dokumen tidak memiliki teks yang dapat dirangkum.');
  const prompt = `Kamu adalah asisten belajar untuk mahasiswa Indonesia. Rangkum materi berikut HANYA berdasarkan isi teks yang diberikan. Dilarang menambahkan informasi yang tidak ada di teks. Jawab dalam Bahasa Indonesia yang mudah dipahami.

Balas dengan JSON valid tanpa penjelasan tambahan, dengan format:
{"title": "judul rangkuman", "sections": [{"heading": "nama bagian/subbab", "points": ["poin penting 1", "poin penting 2"]}]}

Gunakan 3-6 sections, setiap section memiliki 2-5 points yang padat dan informatif.

TEKS DOKUMEN:
${content}`;
  return callLLM(prompt);
}

async function generateQuiz(extractedText, count) {
  const content = clipText(extractedText);
  if (!content) throw new Error('Dokumen tidak memiliki teks yang dapat dijadikan soal.');
  const prompt = `Kamu adalah pembuat soal untuk mahasiswa Indonesia. Buat ${count} soal berdasarkan HANYA isi teks berikut. Dilarang membuat soal tentang hal di luar teks.

Buat variasi jenis soal: pilihan ganda (type "mc" dengan 4 opsi), benar/salah (type "true_false" dengan options ["Benar","Salah"]), dan pertanyaan singkat (type "short" dengan options array kosong).

Balas dengan JSON valid tanpa penjelasan tambahan, format:
{"title": "judul kuis", "questions": [{"type": "mc", "question": "pertanyaan", "options": ["A","B","C","D"], "correct_answer": "opsi yang benar (untuk type short: jawaban singkat)", "explanation": "penjelasan singkat mengapa jawaban itu benar, dalam Bahasa Indonesia"}]}

Pastikan jumlah tepat ${count} soal dan correct_answer untuk mc/true_false sama persis dengan salah satu options.

TEKS DOKUMEN:
${content}`;
  const data = await callLLM(prompt);
  const questions = (data.questions || []).map((q, i) => ({
    type: q.type === 'true_false' || q.type === 'short' ? q.type : 'mc',
    question: String(q.question || ''),
    options: Array.isArray(q.options) ? q.options.map(String) : [],
    correct_answer: String(q.correct_answer ?? ''),
    explanation: String(q.explanation || ''),
    order: i,
  }));
  if (!questions.length) throw new Error('AI tidak menghasilkan soal. Silakan coba lagi.');
  return { title: data.title || 'Kuis Materi', questions };
}

async function generateFlashcards(extractedText, count) {
  const content = clipText(extractedText);
  if (!content) throw new Error('Dokumen tidak memiliki teks untuk dibuat flashcard.');
  const prompt = `Kamu adalah pembuat flashcard belajar untuk mahasiswa Indonesia. Buat ${count} flashcard berdasarkan HANYA isi teks berikut. Dilarang membuat kartu tentang hal di luar teks.

Balas dengan JSON valid tanpa penjelasan tambahan, format:
{"cards": [{"question": "pertanyaan singkat di depan kartu", "answer": "jawaban ringkas di belakang kartu"}]}

Gunakan Bahasa Indonesia. Pastikan tepat ${count} kartu.

TEKS DOKUMEN:
${content}`;
  const data = await callLLM(prompt);
  const cards = (data.cards || []).map((c) => ({
    question: String(c.question || ''),
    answer: String(c.answer || ''),
  })).filter((c) => c.question && c.answer);
  if (!cards.length) throw new Error('AI tidak menghasilkan flashcard. Silakan coba lagi.');
  return cards;
}

module.exports = { status, generateSummary, generateQuiz, generateFlashcards };
