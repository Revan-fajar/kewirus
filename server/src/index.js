require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const documentRoutes = require('./routes/documents');
const quizRoutes = require('./routes/quiz');
const summaryRoutes = require('./routes/summary');
const flashcardRoutes = require('./routes/flashcards');
const historyRoutes = require('./routes/history');
const settingsRoutes = require('./routes/settings');
const aiRoutes = require('./routes/ai');

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', ai: require('./services/aiService').status() });
});

app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/documents', summaryRoutes); // /api/documents/:id/summary(+s)
app.use('/api/documents', flashcardRoutes); // /api/documents/:id/flashcards
app.use('/api/documents', quizRoutes); // /api/documents/:id/quiz(zes)
app.use('/api/quizzes', quizRoutes); // /api/quizzes/my, /:id, /:id/submit
app.use('/api/history', historyRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/ai', aiRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Terjadi kesalahan pada server.' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`StudyBuddy API running on http://localhost:${PORT}`);
});
