const express = require('express');
const router = express.Router();
const prisma = require('../db');
const { requireAuth, requireOwnDocument } = require('../middleware/auth');
const aiService = require('../services/aiService');

const DEFAULT_COUNT = 10;
const MAX_COUNT = 30;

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

function toDTO(card) {
  return { id: card.id, question: card.question, answer: card.answer, createdAt: card.createdAt };
}

// Generate flashcards (replaces the previous set for the document)
router.post('/:id/flashcards', requireAuth, requireReadyDoc, async (req, res, next) => {
  try {
    const count = Math.min(Math.max(parseInt(req.body?.count, 10) || DEFAULT_COUNT, 3), MAX_COUNT);
    const cards = await aiService.generateFlashcards(req.document.extractedText, count);
    await prisma.flashcard.deleteMany({ where: { documentId: req.document.id } });
    const created = await prisma.flashcard.createMany({
      data: cards.map((c) => ({ documentId: req.document.id, question: c.question, answer: c.answer })),
    });
    const list = await prisma.flashcard.findMany({
      where: { documentId: req.document.id },
      orderBy: { id: 'asc' },
    });
    res.status(201).json({ count: created.count, flashcards: list.map(toDTO) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/flashcards', requireAuth, requireOwnDocument, async (req, res, next) => {
  try {
    const cards = await prisma.flashcard.findMany({
      where: { documentId: req.document.id },
      orderBy: { id: 'asc' },
    });
    res.json({ flashcards: cards.map(toDTO) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
