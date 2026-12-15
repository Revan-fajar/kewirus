// Storage service. Default: local disk (server/uploads).
// Optional: Supabase Storage when SUPABASE_URL / SUPABASE_SERVICE_KEY are set.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');

function ensureLocalDir() {
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function usingSupabase() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY);
}

function safeName(fileName) {
  return String(fileName || 'document.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
}

async function saveFile(buffer, originalName) {
  const storedName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeName(originalName)}`;
  if (usingSupabase()) {
    const bucket = process.env.SUPABASE_BUCKET || 'studybuddy-documents';
    const url = `${process.env.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/${bucket}/${storedName}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/pdf',
        'x-upsert': 'true',
      },
      body: buffer,
    });
    if (!res.ok) throw new Error(`Gagal menyimpan ke Supabase Storage (${res.status}).`);
    return { fileUrl: url, localPath: null };
  }
  ensureLocalDir();
  const localPath = path.join(UPLOAD_DIR, storedName);
  fs.writeFileSync(localPath, buffer);
  return { fileUrl: `/uploads/${storedName}`, localPath };
}

async function deleteFile(fileUrl) {
  try {
    if (usingSupabase() && fileUrl && fileUrl.includes('/storage/v1/object/')) {
      const bucket = process.env.SUPABASE_BUCKET || 'studybuddy-documents';
      const objectPath = decodeURIComponent(fileUrl.split(`/object/${bucket}/`)[1] || '');
      if (!objectPath) return;
      await fetch(
        `${process.env.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/${bucket}/${objectPath}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${process.env.SUPABASE_SERVICE_KEY}` },
        }
      );
      return;
    }
    if (fileUrl && fileUrl.startsWith('/uploads/')) {
      const localPath = path.join(UPLOAD_DIR, path.basename(fileUrl));
      if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
    }
  } catch (err) {
    console.warn('Gagal menghapus file storage:', err.message);
  }
}

function localPathFor(fileUrl) {
  if (fileUrl && fileUrl.startsWith('/uploads/')) {
    const p = path.join(UPLOAD_DIR, path.basename(fileUrl));
    if (fs.existsSync(p)) return p;
  }
  return null;
}

module.exports = { saveFile, deleteFile, localPathFor, MAX_FILE_SIZE: 20 * 1024 * 1024 };
