const express = require('express');
const router = express.Router();
const aiService = require('../services/aiService');
const { requireAuth } = require('../middleware/auth');

router.get('/status', requireAuth, (req, res) => {
  res.json(aiService.status());
});

module.exports = router;
