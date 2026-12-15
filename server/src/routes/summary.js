const express = require('express');
const router = express.Router();
const prisma = require('../db');
const { requireAuth, requireOwnDocument } = require('../middleware/auth');
const aiService = require('../services/aiService');

function parseContent(raw) {
  try {
    const parsed = JSON.parse(raw);
    return {
      title: parsed.title || 'Rangkuman Materi',
      sections: Array.isArray(parsed.sections) ? parsed.sections : [],
    };
  } catch {
    return { title: 'Rangkuman Materi', sections: [{ heading: 'Rangkuman', points: [raw] }] };
  }
}

async function requireReadyDoc(req, res, next) {
  await requireOwnDocument(req, res, async () => {
    if (req.document.status !== 'ready' || !req.document.extractedText) {
      return res.status(400).json({
        message:
          req.document.status === 'failed'
            ? `Ekstraksi teks gagal: ${req.document.statusMessage || 'PDF tidak dapat dibaca.'}`
            : 'Dokumen masih diproses. Tunggu hingga status dokumen siap.',
      });
    }
    next();
  });
}

// Generate (or regenerate) summary from the document's extracted text.
router.post('/:id/summary', requireAuth, requireReadyDoc, async (req, res, next) => {
  try {
    const generated = await aiService.generateSummary(req.document.extractedText);
    const content = JSON.stringify({
      title: generated.title || 'Rangkuman Materi',
      sections: Array.isArray(generated.sections) ? generated.sections : [],
    });
    const summary = await prisma.summary.create({
      data: { documentId: req.document.id, content },
    });
    res.status(201).json({
      summary: { id: summary.id, createdAt: summary.createdAt, ...parseContent(content) },
    });
  } catch (err) {
    next(err);
  }
});

// Latest summary for a document
router.get('/:id/summary', requireAuth, requireOwnDocument, async (req, res, next) => {
  try {
    const summary = await prisma.summary.findFirst({
      where: { documentId: req.document.id },
      orderBy: { createdAt: 'desc' },
    });
    if (!summary) return res.json({ summary: null });
    res.json({ summary: { id: summary.id, createdAt: summary.createdAt, ...parseContent(summary.content) } });
  } catch (err) {
    next(err);
  }
});

// All summaries across the user's documents (AI Summary page document picker)
router.get('/:id/summaries', requireAuth, requireOwnDocument, async (req, res, next) => {
  try {
    const summaries = await prisma.summary.findMany({
      where: { documentId: req.document.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ summaries: summaries.map((s) => ({ id: s.id, createdAt: s.createdAt, ...parseContent(s.content) })) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
