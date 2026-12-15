const express = require('express');
const router = express.Router();
const prisma = require('../db');
const { requireAuth } = require('../middleware/auth');

// Study history: quiz results + document processing timeline
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const [results, documents] = await Promise.all([
      prisma.quizResult.findMany({
        where: { userId: req.userId },
        orderBy: { completedAt: 'desc' },
        include: {
          quiz: {
            include: {
              document: { select: { fileName: true } },
              questions: { select: { id: true } },
            },
          },
        },
      }),
      prisma.document.findMany({
        where: { userId: req.userId },
        orderBy: { createdAt: 'desc' },
        include: {
          summaries: { select: { id: true, createdAt: true } },
          quizzes: { select: { id: true } },
          flashcards: { select: { id: true } },
        },
      }),
    ]);

    const quizResults = results.map((r) => ({
      id: r.id,
      score: r.score,
      total: r.total,
      completedAt: r.completedAt,
      quizId: r.quizId,
      quizTitle: r.quiz?.title,
      documentName: r.quiz?.document?.fileName,
      documentId: r.quiz?.documentId,
      retakeAvailable: true,
    }));

    const documentHistory = documents.map((d) => ({
      id: d.id,
      fileName: d.fileName,
      status: d.status,
      statusMessage: d.statusMessage,
      createdAt: d.createdAt,
      summaryCount: d.summaries.length,
      quizCount: d.quizzes.length,
      flashcardCount: d.flashcards.length,
    }));

    res.json({ quizResults, documentHistory });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
