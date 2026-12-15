# StudyBuddy — AI PDF to Quiz

StudyBuddy adalah aplikasi web full-stack yang mengubah dokumen PDF menjadi **rangkuman materi**, **kuis interaktif**, dan **flashcards** secara otomatis dengan bantuan AI.

## Stack

- **Frontend:** React.js (Vite) + Tailwind CSS + Lucide Icons
- **Backend:** Node.js + Express.js
- **Database:** Prisma ORM — SQLite bawaan (siap dijalankan), dengan varian skema PostgreSQL/Supabase
- **AI:** Large Language Model melalui API (Google Gemini atau endpoint OpenAI-compatible). API key hanya dibaca dari environment variables di sisi server, tidak pernah dikirim ke frontend.
- **PDF:** ekstraksi teks dengan pdf-parse; OCR fallback untuk PDF hasil scan (tesseract.js + pdf-to-img)
- **Storage:** lokal (`server/uploads/`) secara default; optional Supabase Storage

## Struktur Folder

```
kewirausahaan/
├── client/          # React + Vite + Tailwind (frontend)
│   └── src/
│       ├── components/   # Layout dashboard, komponen reusable
│       ├── context/      # AuthContext (JWT)
│       ├── lib/          # axios instance
│       └── pages/        # Landing, Login, Register, Dashboard, Upload, Documents, Summary, Quiz, Flashcards, History, Settings
└── server/          # Express API + Prisma
    ├── prisma/      # schema.prisma (SQLite) & schema.postgres.prisma
    ├── src/
    │   ├── middleware/  # JWT auth + kepemilikan dokumen
    │   ├── routes/      # auth, documents, quiz, summary, flashcards, history, settings, ai
    │   ├── services/    # aiService, pdfService (OCR), storageService
    │   └── index.js
    └── uploads/     # penyimpanan PDF lokal (auto-created)
```

## Menjalankan Aplikasi (Development)

Terminal 1 — backend:

```powershell
cd d:\kewirausahaan\server
npm install          # sekali saja
npm run db:push      # buat/migrasi database SQLite
npm run dev          # API berjalan di http://localhost:4000
```

Terminal 2 — frontend:

```powershell
cd d:\kewirausahaan\client
npm install          # sekali saja
npm run dev          # terbuka di http://localhost:5173
```

Buka `http://localhost:5173`, daftar akun, lalu unggah PDF.

## Konfigurasi AI (wajib untuk fitur AI)

Salin `server/.env.example` menjadi `server/.env` bila belum ada, lalu isi salah satu:

```
AI_PROVIDER=gemini
GEMINI_API_KEY=isi-api-key-anda
```

atau gunakan endpoint OpenAI-compatible:

```
AI_PROVIDER=openai
OPENAI_API_KEY=isi-api-key-anda
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

Restart server setelah mengubah `.env`. Tanpa API key, aplikasi tetap berjalan namun fitur AI menampilkan pesan bahwa layanan AI belum dikonfigurasi.

## Beralih ke PostgreSQL / Supabase

1. Salin `server/prisma/schema.postgres.prisma` menimpa `server/prisma/schema.prisma`.
2. Isi `DATABASE_URL` pada `server/.env` dengan connection string PostgreSQL/Supabase.
3. Jalankan `npx prisma db push`.

Untuk penyimpanan file di cloud, isi `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, dan `SUPABASE_BUCKET`; tanpa itu file disimpan di `server/uploads/`.

## Catatan Keamanan

- Password di-hash menggunakan bcrypt.
- Autentikasi berbasis JWT; halaman dashboard dilindungi di frontend dan setiap endpoint API memverifikasi token.
- Semua query dokumen/rangkuman/kuis/flashcards difilter per `userId`, sehingga pengguna hanya dapat mengakses dokumen miliknya sendiri.
- API key AI hanya ada di environment variables server.

## Produksi (ringkas)

Backend: `npm start` di `server/` (set keduanya `NODE_ENV=production` dan gunakan PostgreSQL).
Frontend: `npm run build` di `client/` hasilkan folder `dist/` yang dapat dilayani Nginx/Vercel/Netlify dengan proxy `/api` dan `/uploads` ke backend.

## Verifikasi Lokal

Repositori menyertakan dua skrip verifikasi di folder `server/`:

```powershell
cd d:\kewirausahaan\server
node make-test-pdf.mjs   # membuat test-sample.pdf berisi teks uji
node api-test.mjs        # 36 pemeriksaan end-to-end (jalankan saat API sedang berjalan)
```

Skrip menguji registrasi/login validasi, proteksi JWT, upload PDF (format, batas 20 MB, ekstraksi teks), pesan "layanan AI belum dikonfigurasi", statistik/riwayat, pengaturan profil/password, isolasi data antar pengguna, unduhan file terproteksi, dan penghapusan dokumen. Jalur OCR (pdf-to-img + tesseract.js) juga sudah diverifikasi membaca teks dari hasil rasterisasi halaman.
