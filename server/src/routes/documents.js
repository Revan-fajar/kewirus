const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const prisma = require('../db');
const { requireAuth, requireOwnDocument } = require('../middleware/auth');
const storage = require('../services/storageService');
const pdfService = require('../services/pdfService');
const aiService = require('../services/aiService');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: storage.MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    const okExt = path.extname(file.originalname || '').toLowerCase() === '.pdf';
    const okMime = file.mimetype === 'application/pdf' || file.mimetype === 'application/octet-stream';
    if (okExt && okMime) return cb(null, true);
    cb(new Error('Format file tidak didukung. Hanya file PDF yang diperbolehkan.'));
  },
});

function toDTO(doc) {
  return {
    id: doc.id,
    fileName: doc.fileName,
    fileUrl: doc.fileUrl,
    fileSize: doc.fileSize,
    status: doc.status,
    statusMessage: doc.statusMessage,
    hasText: Boolean(doc.extractedText && doc.extractedText.trim()),
    textPreview: doc.extractedText ? doc.extractedText.slice(0, 200) : null,
    createdAt: doc.createdAt,
  };
}

async function processDocument(documentId) {
  const doc = await prisma.document.findUnique({ where: { id: documentId } });
  if (!doc) return;
  try {
    await prisma.document.update({
      where: { id: doc.id },
      data: { status: 'processing', statusMessage: 'Sedang mengekstrak teks dari PDF...' },
    });
    const localPath = storage.localPathFor(doc.fileUrl);
    if (!localPath) {
      throw new Error('File dokumen tidak ditemukan di penyimpanan.');
    }
    const fs = require('fs');
    const buffer = fs.readFileSync(localPath);
    const { text, method } = await pdfService.extractText(buffer);
    await prisma.document.update({
      where: { id: doc.id },
      data: {
        extractedText: text,
        status: 'ready',
        statusMessage: method === 'ocr' ? 'Teks berhasil dibaca melalui OCR.' : 'Teks berhasil diekstrak.',
      },
    });
    console.log(`Document ${doc.id} ready (${method}), ${text.length} chars.`);
  } catch (err) {
    console.error(`Document ${doc.id} failed:`, err.message);
    await prisma.document.update({
      where: { id: doc.id },
      data: { status: 'failed', statusMessage: err.message || 'PDF gagal diproses.' },
    });
  }
}

// ===== Dashboard stats =====
router.get('/stats', requireAuth, async (req, res, next) => {
  try {
    const userId = req.userId;
    const [documents, summaries, quizzesTaken, results, recentDocs, recentResults, recentSummaries] =
      await Promise.all([
        prisma.document.count({ where: { userId } }),
        prisma.summary.count({ where: { document: { userId } } }),
        prisma.quizResult.count({ where: { userId } }),
        prisma.quizResult.findMany({ where: { userId } }),
        prisma.document.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { summaries: { select: { id: true } }, quizzes: { select: { id: true } } },
        }),
        prisma.quizResult.findMany({
          where: { userId },
          orderBy: { completedAt: 'desc' },
          take: 5,
          include: { quiz: { include: { document: { select: { fileName: true } } } } },
        }),
        prisma.summary.findMany({
          where: { document: { userId } },
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { document: { select: { fileName: true } } },
        }),
      ]);

    const avgScore = results.length
      ? results.reduce((sum, r) => sum + r.score, 0) / results.length
      : 0;

    const activities = [];
    recentDocs.forEach((d) =>
      activities.push({
        type: 'document',
        label: `Mengunggah dokumen "${d.fileName}"`,
        status: d.status,
        createdAt: d.createdAt,
      })
    );
    recentResults.forEach((r) =>
      activities.push({
        type: 'quiz',
        label: `Mengerjakan kuis "${r.quiz?.title || 'Kuis'}" dengan skor ${Math.round(r.score)}`,
        createdAt: r.completedAt,
      })
    );
    recentSummaries.forEach((s) =>
      activities.push({
        type: 'summary',
        label: `Membuat rangkuman untuk "${s.document?.fileName || 'dokumen'}"`,
        createdAt: s.createdAt,
      })
    );
    activities.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      totalDocuments: documents,
      totalSummaries: summaries,
      totalQuizzesTaken: quizzesTaken,
      averageScore: Math.round(avgScore * 10) / 10,
      recentDocuments: recentDocs.map(toDTO),
      activities: activities.slice(0, 8),
    });
  } catch (err) {
    next(err);
  }
});

// ===== List & upload =====
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const docs = await prisma.document.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ documents: docs.map(toDTO) });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/upload',
  requireAuth,
  (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        const message =
          err.code === 'LIMIT_FILE_SIZE'
            ? 'Ukuran file melebihi batas maksimal 20 MB.'
            : err.message;
        return res.status(400).json({ message });
      }
      next();
    });
  },
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ message: 'File PDF wajib dipilih.' });
      const { fileUrl } = await storage.saveFile(req.file.buffer, req.file.originalname);
      const doc = await prisma.document.create({
        data: {
          userId: req.userId,
          fileName: req.file.originalname,
          fileUrl,
          fileSize: req.file.size,
          status: 'pending',
          statusMessage: 'Menunggu proses ekstraksi teks.',
        },
      });
      processDocument(doc.id).catch((e) => console.error('processDocument error:', e));
      res.status(201).json({ document: toDTO(doc), message: 'Upload berhasil. Dokumen sedang diproses.' });
    } catch (err) {
      next(err);
    }
  }
);

// Retry extraction for failed documents
router.post('/:id/process', requireAuth, requireOwnDocument, async (req, res, next) => {
  try {
    if (req.document.status === 'processing') {
      return res.json({ message: 'Dokumen sedang diproses.' });
    }
    processDocument(req.document.id).catch((e) => console.error(e));
    res.json({ message: 'Proses dokumen dimulai ulang.' });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, requireOwnDocument, async (req, res, next) => {
  try {
    res.json({ document: toDTO(req.document) });
  } catch (err) {
    next(err);
  }
});

// Authenticated download of the stored PDF (owner only). Falls back to a
// Supabase URL when cloud storage is configured.
router.get('/:id/file', requireAuth, requireOwnDocument, (req, res) => {
  try {
    const doc = req.document;
    if (doc.fileUrl && /^https?:\/\//.test(doc.fileUrl)) {
      return res.json({ url: doc.fileUrl });
    }
    const localPath = storage.localPathFor(doc.fileUrl);
    if (!localPath) return res.status(404).json({ message: 'File dokumen tidak ditemukan.' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(doc.fileName)}"`);
    res.sendFile(localPath);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireOwnDocument, async (req, res, next) => {
  try {
    await storage.deleteFile(req.document.fileUrl);
    await prisma.document.delete({ where: { id: req.document.id } }); // cascades
    res.json({ message: 'Dokumen dan semua data terkait berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
