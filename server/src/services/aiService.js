// AI service — menggunakan @google/genai SDK resmi.
// API key HANYA dibaca dari environment variable di sisi server,
// tidak pernah dikirim ke frontend.

const { GoogleGenAI } = require('@google/genai');

const MAX_TEXT_CHARS = 15000;

// Model default yang sudah diverifikasi aktif untuk key AQ. maupun AIzaSy.
const DEFAULT_MODEL = 'models/gemini-3.1-flash-lite';

function getModel() {
  const m = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  // Pastikan format pakai prefix "models/" yang dibutuhkan SDK v3+
  return m.startsWith('models/') ? m : `models/${m}`;
}

function getClient() {
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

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
      : 'Layanan AI belum dikonfigurasi. Tambahkan GEMINI_API_KEY di file server/.env lalu restart server.',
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

// Panggil Gemini via SDK resmi @google/genai
async function callGeminiSDK(prompt) {
  const ai = getClient();
  const model = getModel();
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: { temperature: 0.4 },
  });
  return response.text || '';
}

// Panggil OpenAI-compatible endpoint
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
      messages: [{ role: 'user', content: prompt }],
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
  // Hapus markdown code fence jika ada
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) text = fence[1].trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error('AI mengembalikan format yang tidak dapat dibaca. Silakan coba lagi.');
  }
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch (e) {
    throw new Error('AI mengembalikan JSON yang tidak valid. Silakan coba lagi.');
  }
}

async function callLLM(prompt) {
  ensureConfigured();
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  let raw;
  if (provider === 'openai') {
    raw = await callOpenAI(prompt);
  } else {
    raw = await callGeminiSDK(prompt);
  }
  return parseJson(raw);
}

// ===== Endpoint test koneksi AI =====
async function testConnection() {
  ensureConfigured();
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  if (provider === 'openai') {
    const raw = await callOpenAI('{"test": "ok"}');
    return { ok: true, provider: 'openai', raw: raw.slice(0, 50) };
  }
  const ai = getClient();
  const model = getModel();
  const response = await ai.models.generateContent({
    model,
    contents: 'Balas hanya dengan JSON: {"status":"ok"}',
    config: { temperature: 0 },
  });
  const text = response.text || '';
  return { ok: true, provider: 'gemini', model, raw: text.slice(0, 100) };
}

// ===== AI Summary =====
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

// ===== Smart Quiz =====
async function generateQuiz(extractedText, count) {
  const content = clipText(extractedText);
  if (!content) throw new Error('Dokumen tidak memiliki teks yang dapat dijadikan soal.');
  const prompt = `Kamu adalah pembuat soal untuk mahasiswa Indonesia. Buat ${count} soal berdasarkan HANYA isi teks berikut. Dilarang membuat soal tentang hal di luar teks.

Buat variasi jenis soal: pilihan ganda (type "mc" dengan 4 opsi), benar/salah (type "true_false" dengan options ["Benar","Salah"]), dan pertanyaan singkat (type "short" dengan options array kosong).

Balas dengan JSON valid tanpa penjelasan tambahan, format:
{"title": "judul kuis", "questions": [{"type": "mc", "question": "pertanyaan", "options": ["A","B","C","D"], "correct_answer": "opsi yang benar", "explanation": "penjelasan singkat dalam Bahasa Indonesia"}]}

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

// ===== Flashcards =====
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
  const cards = (data.cards || [])
    .map((c) => ({ question: String(c.question || ''), answer: String(c.answer || '') }))
    .filter((c) => c.question && c.answer);
  if (!cards.length) throw new Error('AI tidak menghasilkan flashcard. Silakan coba lagi.');
  return cards;
}

module.exports = { status, testConnection, generateSummary, generateQuiz, generateFlashcards };
