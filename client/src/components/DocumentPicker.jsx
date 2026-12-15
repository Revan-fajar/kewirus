import { useEffect, useState } from 'react';
import api from '../lib/api';

// Dropdown listing the user's documents. Only documents with extracted text
// (status === 'ready') are selectable for AI features.
export default function DocumentPicker({ value, onChange, onlyReady = true, label = 'Pilih dokumen' }) {
  const [documents, setDocuments] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/documents')
      .then((res) => setDocuments(res.data.documents))
      .catch(() => setError('Gagal memuat daftar dokumen.'));
  }, []);

  const selectable = onlyReady ? documents.filter((d) => d.status === 'ready') : documents;

  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-[#4a4a4a]">{label}</label>
      <select
        className="input-field"
        value={value || ''}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      >
        <option value="">— Pilih dokumen PDF Anda —</option>
        {selectable.map((d) => (
          <option key={d.id} value={d.id}>
            {d.fileName}
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-rose-600">{error}</p>}
      {!error && documents.length > 0 && selectable.length === 0 && (
        <p className="text-xs text-monkeygrey">
          Semua dokumen masih diproses atau gagal diekstrak. Unggah PDF berisi teks agar dapat digunakan.
        </p>
      )}
      {!error && documents.length === 0 && (
        <p className="text-xs text-monkeygrey">
          Anda belum memiliki dokumen. <a className="text-dustypink underline" href="/upload">Unggah PDF</a> terlebih dahulu.
        </p>
      )}
    </div>
  );
}
