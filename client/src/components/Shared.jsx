import { Loader2, BookOpen, FileText, ListChecks, Sparkles, FileWarning } from 'lucide-react';

export function PageLoader({ label = 'Memuat...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-monkeygrey">
      <Loader2 className="h-8 w-8 animate-spin text-dustypink" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function AiWorking({ label = 'AI sedang membaca dokumen Anda...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-14">
      <div className="relative">
        <div className="absolute inset-0 animate-ping rounded-full bg-pinkpastel/60" />
        <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-pinkpastel">
          <Sparkles className="h-7 w-7 text-dustypink" />
        </div>
      </div>
      <p className="text-sm font-medium text-monkeygrey">{label}</p>
      <p className="text-xs text-monkeygrey/70">Proses ini bisa memakan waktu hingga 1 menit.</p>
    </div>
  );
}

const statusStyles = {
  pending: 'bg-amber-100 text-amber-700',
  processing: 'bg-sky-100 text-sky-700',
  ready: 'bg-emerald-100 text-emerald-700',
  failed: 'bg-rose-100 text-rose-700',
};
const statusLabels = {
  pending: 'Menunggu',
  processing: 'Memproses',
  ready: 'Siap',
  failed: 'Gagal',
};

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
        statusStyles[status] || statusStyles.pending
      }`}
    >
      {statusLabels[status] || status}
    </span>
  );
}

export function EmptyState({ icon = 'docs', title, description, action }) {
  const icons = {
    docs: <FileText className="h-10 w-10 text-dustypink/60" />,
    quiz: <ListChecks className="h-10 w-10 text-dustypink/60" />,
    summary: <BookOpen className="h-10 w-10 text-dustypink/60" />,
    failed: <FileWarning className="h-10 w-10 text-rose-400" />,
  };
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-pinkpastel bg-white/60 px-6 py-12 text-center">
      {icons[icon] || icons.docs}
      <p className="font-medium text-[#4a4a4a]">{title}</p>
      {description && <p className="max-w-md text-sm text-monkeygrey/80">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div className="animate-fadeUp rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {message}
    </div>
  );
}

export function SuccessBanner({ message }) {
  if (!message) return null;
  return (
    <div className="animate-fadeUp rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
      {message}
    </div>
  );
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
}

export function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
