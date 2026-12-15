import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { UploadCloud, FileText, RefreshCw, FileCheck2, AlertCircle } from 'lucide-react';
import api, { apiError } from '../lib/api';
import {
  StatusBadge,
  EmptyState,
  ErrorBanner,
  SuccessBanner,
  formatBytes,
  formatDate,
} from '../components/Shared.jsx';

const MAX_SIZE = 20 * 1024 * 1024;

export default function Upload() {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [documents, setDocuments] = useState([]);
  const [dragOver, setDragOver] = useState(false);

  async function loadDocuments() {
    try {
      const res = await api.get('/documents');
      setDocuments(res.data.documents);
    } catch (err) {
      setError(apiError(err));
    }
  }

  useEffect(() => {
    loadDocuments();
    const timer = setInterval(loadDocuments, 4000); // live status updates
    return () => clearInterval(timer);
  }, []);

  function pickFile(selected) {
    setError('');
    setSuccess('');
    if (!selected) return;
    if (selected.type !== 'application/pdf' && !selected.name.toLowerCase().endsWith('.pdf')) {
      setError('Format file tidak didukung. Hanya file PDF yang diperbolehkan.');
      return;
    }
    if (selected.size > MAX_SIZE) {
      setError('Ukuran file melebihi batas maksimal 20 MB.');
      return;
    }
    setFile(selected);
    setProgress(0);
  }

  async function startUpload() {
    if (!file) return;
    setUploading(true);
    setError('');
    setSuccess('');
    setProgress(0);
    const data = new FormData();
    data.append('file', file);
    try {
      const res = await api.post('/documents/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
        },
      });
      setSuccess(res.data.message || 'Upload berhasil. Dokumen sedang diproses.');
      setFile(null);
      loadDocuments();
    } catch (err) {
      setError(apiError(err, 'Upload gagal.'));
    } finally {
      setUploading(false);
    }
  }

  async function retry(doc) {
    try {
      await api.post(`/documents/${doc.id}/process`);
      loadDocuments();
    } catch (err) {
      setError(apiError(err));
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-[#4a4a4a]">Upload PDF</h1>
        <p className="mt-1 text-sm text-monkeygrey">
          Unggah materi belajar Anda dalam format PDF (maksimal 20 MB). Teks akan diekstrak
          otomatis, termasuk dokumen hasil scan melalui OCR.
        </p>
      </div>

      <ErrorBanner message={error} />
      <SuccessBanner message={success} />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          pickFile(e.dataTransfer.files?.[0]);
        }}
        className={`rounded-2xl border-2 border-dashed p-10 text-center transition ${
          dragOver ? 'border-dustypink bg-pinkpastel/30' : 'border-pinkpastel bg-white'
        }`}
      >
        <UploadCloud className="mx-auto h-12 w-12 text-dustypink/70" />
        <p className="mt-3 font-medium text-[#4a4a4a]">Tarik & letakkan file PDF di sini</p>
        <p className="text-sm text-monkeygrey">atau pilih file dari perangkat Anda</p>
        <button className="btn-primary mt-5" onClick={() => inputRef.current?.click()} disabled={uploading}>
          <FileText className="h-4 w-4" /> Pilih File PDF
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0])}
        />
      </div>

      {file && (
        <div className="card-base animate-fadeUp space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-pinkpastel/60 text-dustypink">
                <FileCheck2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-medium text-[#4a4a4a]">{file.name}</p>
                <p className="text-xs text-monkeygrey">{formatBytes(file.size)}</p>
              </div>
            </div>
            <button className="btn-primary" onClick={startUpload} disabled={uploading}>
              <UploadCloud className="h-4 w-4" /> {uploading ? `${progress}%` : 'Unggah Sekarang'}
            </button>
          </div>
          {uploading && (
            <div className="h-2 w-full overflow-hidden rounded-full bg-pinkpastel/50">
              <div
                className="h-full rounded-full bg-dustypink transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>
      )}

      <section className="space-y-3">
        <h2 className="font-semibold text-[#4a4a4a]">Dokumen Anda</h2>
        {documents.length === 0 ? (
          <EmptyState title="Belum ada dokumen" description="Dokumen yang Anda unggah akan tampil di sini beserta status prosesnya." />
        ) : (
          <ul className="space-y-3">
            {documents.map((d) => (
              <li key={d.id} className="card-base flex flex-wrap items-center justify-between gap-3 !p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="h-8 w-8 shrink-0 text-dustypink" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#4a4a4a]">{d.fileName}</p>
                    <p className="text-xs text-monkeygrey">
                      {formatBytes(d.fileSize)} • {formatDate(d.createdAt)}
                    </p>
                    {d.status === 'failed' && d.statusMessage && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-rose-600">
                        <AlertCircle className="h-3 w-3" /> {d.statusMessage}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={d.status} />
                  {d.status === 'failed' && (
                    <button className="btn-secondary !px-4 !py-1.5 text-xs" onClick={() => retry(d)}>
                      <RefreshCw className="h-3.5 w-3.5" /> Coba Lagi
                    </button>
                  )}
                  {d.status === 'ready' && (
                    <Link to={`/summary?doc=${d.id}`} className="btn-secondary !px-4 !py-1.5 text-xs">
                      Buat Rangkuman
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
