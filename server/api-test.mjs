// End-to-end API verification for StudyBuddy (run with server already started).
import fs from 'fs';

const BASE = 'http://localhost:4000/api';
let passed = 0;
let failed = 0;

function check(name, cond, extra = '') {
  if (cond) {
    passed += 1;
    console.log(`PASS: ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL: ${name} ${extra}`);
  }
}

async function req(method, path, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) {
    payload = form; // FormData (fetch sets content type)
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(BASE + path, { method, headers, body: payload });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

const email = `test${Date.now()}@studybuddy.test`;
const email2 = `test2${Date.now()}@studybuddy.test`;

// --- auth ---
let r = await req('POST', '/auth/register', {
  body: { name: 'Mahasiswa Uji', email, password: 'password123' },
});
check('register 201 + token', r.status === 201 && !!r.data.token, JSON.stringify(r.data));
const token = r.data?.token;

r = await req('POST', '/auth/register', {
  body: { name: 'Mahasiswa Uji', email, password: 'password123' },
});
check('duplicate email rejected 409', r.status === 409);

r = await req('POST', '/auth/register', {
  body: { name: 'A', email: 'bad', password: '123' },
});
check('invalid register input 400', r.status === 400);

r = await req('POST', '/auth/login', { body: { email, password: 'wrongpass1' } });
check('wrong password 401', r.status === 401);

r = await req('POST', '/auth/login', { body: { email, password: 'password123' } });
check('login 200 + token', r.status === 200 && !!r.data.token);

r = await req('GET', '/auth/me', { token });
check('GET /auth/me returns user', r.status === 200 && r.data.user?.email === email);

// --- protected routes require token ---
r = await req('GET', '/documents');
check('documents without token 401', r.status === 401);

// --- upload valid pdf ---
const pdfBuffer = fs.readFileSync(new URL('./test-sample.pdf', import.meta.url));
const fd = new FormData();
fd.append('file', new Blob([pdfBuffer], { type: 'application/pdf' }), 'test-materi.pdf');
r = await req('POST', '/documents/upload', { token, form: fd });
check('upload pdf 201', r.status === 201 && !!r.data.document, JSON.stringify(r.data));
const docId = r.data?.document?.id;

// --- upload invalid file type ---
const fd2 = new FormData();
fd2.append('file', new Blob(['hello'], { type: 'text/plain' }), 'notes.txt');
r = await req('POST', '/documents/upload', { token, form: fd2 });
check('non-pdf upload rejected 400', r.status === 400);

// --- upload oversized file (21 MB) ---
const big = Buffer.alloc(21 * 1024 * 1024, 65);
const fd3 = new FormData();
fd3.append('file', new Blob([big], { type: 'application/pdf' }), 'big.pdf');
r = await req('POST', '/documents/upload', { token, form: fd3 });
check('oversized upload rejected 400', r.status === 400, `status=${r.status}`);

// --- wait for extraction ---
let doc = null;
for (let i = 0; i < 20; i += 1) {
  await new Promise((res) => setTimeout(res, 500));
  r = await req('GET', `/documents/${docId}`, { token });
  doc = r.data?.document;
  if (doc && ['ready', 'failed'].includes(doc.status)) break;
}
check('extraction finished', !!doc, JSON.stringify(doc));
check('document ready with text', doc?.status === 'ready' && doc.hasText === true, JSON.stringify(doc));

// --- AI endpoints without key: clear message, no dummy data ---
r = await req('POST', `/documents/${docId}/summary`, { token, body: {} });
check('summary without AI key 503 + message', r.status === 503 && /belum dikonfigurasi/.test(r.data?.message || ''), JSON.stringify(r.data));

r = await req('POST', `/documents/${docId}/quiz`, { token, body: { count: 5 } });
check('quiz without AI key 503 + message', r.status === 503 && /belum dikonfigurasi/.test(r.data?.message || ''));

r = await req('POST', `/documents/${docId}/flashcards`, { token, body: { count: 10 } });
check('flashcards without AI key 503 + message', r.status === 503 && /belum dikonfigurasi/.test(r.data?.message || ''));

r = await req('GET', '/ai/status', { token });
check('ai status reports unconfigured', r.status === 200 && r.data.configured === false);

// --- summary/quiz/flashcards endpoints return empty states ---
r = await req('GET', `/documents/${docId}/summary`, { token });
check('summary GET empty ok', r.status === 200 && r.data.summary === null);

r = await req('GET', `/documents/${docId}/flashcards`, { token });
check('flashcards GET empty ok', r.status === 200 && Array.isArray(r.data.flashcards));

r = await req('GET', `/documents/${docId}/quizzes`, { token });
check('quizzes list empty ok', r.status === 200 && Array.isArray(r.data.quizzes));

r = await req('GET', '/quizzes/my', { token });
check('quizzes/my empty ok', r.status === 200 && Array.isArray(r.data.quizzes));

r = await req('GET', `/quizzes/999`, { token });
check('missing quiz 404', r.status === 404);

// --- stats & history reflect the uploaded doc ---
r = await req('GET', '/documents/stats', { token });
check('stats totalDocuments = 1', r.status === 200 && r.data.totalDocuments === 1, JSON.stringify(r.data));
check('stats has activity', Array.isArray(r.data.activities) && r.data.activities.length > 0);

r = await req('GET', '/history', { token });
check('history lists document', r.status === 200 && r.data.documentHistory.length === 1);

// --- settings ---
r = await req('PUT', '/settings/profile', { token, body: { name: 'Nama Baru' } });
check('profile update ok', r.status === 200 && r.data.user.name === 'Nama Baru');

r = await req('PUT', '/settings/password', { token, body: { currentPassword: 'salahpass', newPassword: 'password456' } });
check('wrong current password 401', r.status === 401);

r = await req('PUT', '/settings/password', { token, body: { currentPassword: 'password123', newPassword: 'password456' } });
check('password update ok', r.status === 200);

r = await req('POST', '/auth/login', { body: { email, password: 'password456' } });
check('login with new password ok', r.status === 200);

// --- ownership isolation ---
r = await req('POST', '/auth/register', {
  body: { name: 'User Kedua', email: email2, password: 'password123' },
});
const token2 = r.data?.token;
r = await req('GET', `/documents/${docId}`, { token: token2 });
check('other user cannot read document (404)', r.status === 404);

r = await req('DELETE', `/documents/${docId}`, { token: token2 });
check('other user cannot delete document (404)', r.status === 404);

r = await req('GET', '/documents', { token: token2 });
check('second user sees zero documents', r.status === 200 && r.data.documents.length === 0);

// --- authenticated file download (owner only) ---
r = await req('GET', `/documents/${docId}/file`, { token });
check('owner downloads pdf file 200', r.status === 200);

r = await req('GET', `/documents/${docId}/file`, {});
check('file download without token 401', r.status === 401);

const fileRes = await fetch(`${BASE}/documents/${docId}/file`, {
  headers: { Authorization: `Bearer ${token}` },
});
const fileBody = Buffer.from(await fileRes.arrayBuffer());
check(
  'downloaded bytes match original pdf',
  fileRes.status === 200 && fileBody.length === pdfBuffer.length
);

// --- delete document (owner) ---
r = await req('DELETE', `/documents/${docId}`, { token });
check('owner deletes document', r.status === 200);

r = await req('GET', `/documents/${docId}`, { token });
check('deleted document gone (404)', r.status === 404);

console.log(`\nRESULT: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
