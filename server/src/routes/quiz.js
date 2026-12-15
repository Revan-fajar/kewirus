const express = require('express');
const router = express.Router();
const prisma = require('../db');
const { requireAuth, requireOwnDocument } = require('../middleware/auth');
const aiService = require('../services/aiService');

const DEFAULT_COUNT = 5;
const MAX_COUNT = 20;

// ---- helpers ----

function questionDTO(q, reveal = false) {
  const dto = {
    id: q.id,
    type: q.type,
    question: q.question,
    options: JSON.parse(q.options || '[]'),
  };
  if (reveal) {
    dto.correctAnswer = q.correctAnswer;
    dto.explanation = q.explanation;
  }
  return dto;
}

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function gradeAnswer(question, answer) {
  const given = normalize(answer);
  if (!given) return false;
  const correct = normalize(question.correctAnswer);
  if (question.type === 'short') {
    if (given === correct) return true;
    const correctTokens = new Set(correct.split(' ').filter((t) => t.length > 2));
    if (correctTokens.size === 0) return given.includes(correct);
    let hits = 0;
    for (const token of given.split(' ')) if (correctTokens.has(token)) hits += 1;
    return hits / correctTokens.size >= 0.6;
  }
  return given === correct;
}

async function getOwnQuiz(req, res, next) {
  try {
    const quiz = await prisma.quiz.findFirst({
      where: { id: parseInt(req.params.id, 10), document: { userId: req.userId } },
      include: { questions: { orderBy: { order: 'asc' } }, document: { select: { fileName: true } } },
    });
    if (!quiz) return res.status(404).json({ message: 'Kuis tidak ditemukan.' });
    req.quiz = quiz;
    next();
  } catch (err) {
    next(err);
  }
}

// ---- document-scoped routes (mounted under /api/documents) ----

// Generate a new quiz from the document content
router.post('/:id/quiz', requireAuth, requireOwnDocument, async (req, res, next) => {
  try {
    const document = req.document;
    if (document.status !== 'ready' || !document.extractedText) {
      return res.status(400).json({
        message:
          document.status === 'failed'
            ? `Ekstraksi teks gagal: ${document.statusMessage || 'PDF tidak dapat dibaca.'}`
            : 'Dokumen masih diproses. Tunggu hingga status dokumen siap.',
      });
    }
    const count = Math.min(Math.max(parseInt(req.body?.count, 10) || DEFAULT_COUNT, 3), MAX_COUNT);
    const generated = await aiService.generateQuiz(document.extractedText, count);
    const quiz = await prisma.quiz.create({
      data: {
        documentId: document.id,
        title: generated.title || `Kuis: ${document.fileName}`,
        totalQuestions: generated.questions.length,
        questions: {
          create: generated.questions.map((q) => ({
            question: q.question,
            type: q.type,
            options: JSON.stringify(q.type === 'true_false' ? ['Benar', 'Salah'] : q.options),
            correctAnswer: q.correct_answer,
            explanation: q.explanation,
            order: q.order,
          })),
        },
      },
      include: { questions: { orderBy: { order: 'asc' } } },
    });
    res.status(201).json({
      quiz: {
        id: quiz.id,
        title: quiz.title,
        totalQuestions: quiz.totalQuestions,
        createdAt: quiz.createdAt,
        questions: quiz.questions.map((q) => questionDTO(q)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// List quizzes generated for a document (with the user's latest score)
router.get('/:id/quizzes', requireAuth, requireOwnDocument, async (req, res, next) => {
  try {
    const quizzes = await prisma.quiz.findMany({
      where: { documentId: req.document.id },
      orderBy: { createdAt: 'desc' },
      include: {
        results: { where: { userId: req.userId }, orderBy: { completedAt: 'desc' }, take: 1 },
      },
    });
    res.json({
      quizzes: quizzes.map((q) => ({
        id: q.id,
        title: q.title,
        totalQuestions: q.totalQuestions,
        createdAt: q.createdAt,
        lastScore: q.results[0]?.score ?? null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// ---- quiz-scoped routes (mounted under /api/quizzes) ----

router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const quizzes = await prisma.quiz.findMany({
      where: { document: { userId: req.userId } },
      orderBy: { createdAt: 'desc' },
      include: {
        document: { select: { fileName: true } },
        results: { where: { userId: req.userId }, orderBy: { completedAt: 'desc' }, take: 1 },
      },
    });
    res.json({
      quizzes: quizzes.map((q) => ({
        id: q.id,
        title: q.title,
        totalQuestions: q.totalQuestions,
        createdAt: q.createdAt,
        documentName: q.document?.fileName,
        lastScore: q.results[0]?.score ?? null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, getOwnQuiz, (req, res) => {
  const quiz = req.quiz;
  res.json({
    quiz: {
      id: quiz.id,
      title: quiz.title,
      totalQuestions: quiz.totalQuestions,
      createdAt: quiz.createdAt,
      questions: quiz.questions.map((q) => questionDTO(q)),
    },
  });
});

// Submit answers: grade server-side, save the result, reveal correct answers
router.post('/:id/submit', requireAuth, getOwnQuiz, async (req, res, next) => {
  try {
    const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    const byQuestion = new Map(answers.map((a) => [parseInt(a.questionId, 10), a.answer]));

    let correct = 0;
    const details = req.quiz.questions.map((q) => {
      const given = byQuestion.has(q.id) ? byQuestion.get(q.id) : '';
      const isCorrect = gradeAnswer(q, given);
      if (isCorrect) correct += 1;
      return {
        ...questionDTO(q, true),
        userAnswer: given || null,
        isCorrect,
      };
    });

    const total = req.quiz.questions.length;
    const score = total ? Math.round((correct / total) * 1000) / 10 : 0;

    const result = await prisma.quizResult.create({
      data: { userId: req.userId, quizId: req.quiz.id, score, total },
    });

    res.json({
      result: { id: result.id, score, correct, total, completedAt: result.completedAt },
      details,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
