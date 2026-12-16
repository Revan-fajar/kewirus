const express = require('express');
const router = express.Router();
const aiService = require('../services/aiService');
const { requireAuth } = require('../middleware/auth');

// Status konfigurasi AI (apakah key sudah diisi)
router.get('/status', requireAuth, (req, res) => {
  res.json(aiService.status());
});

// Test koneksi langsung ke Gemini — berguna untuk debug di Settings
router.get('/test', requireAuth, async (req, res, next) => {
  try {
    const result = await aiService.testConnection();
    res.json({ success: true, ...result });
  } catch (err) {
    // Sembunyikan API key dari pesan error
    const safeMessage = (err.message || '')
      .replace(/key[=:]\S+/gi, 'key=[REDACTED]')
      .replace(/Bearer \S+/gi, 'Bearer [REDACTED]');
    res.status(err.status || 500).json({ success: false, message: safeMessage });
  }
});

module.exports = router;
