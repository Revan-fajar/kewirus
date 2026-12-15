const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const prisma = require('../db');
const { requireAuth } = require('../middleware/auth');

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    const ai = require('../services/aiService').status();
    res.json({
      user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt },
      ai: { configured: ai.configured },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    if (name.length < 2) return res.status(400).json({ message: 'Nama minimal 2 karakter.' });
    const user = await prisma.user.update({ where: { id: req.userId }, data: { name } });
    res.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    next(err);
  }
});

router.put('/password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Password saat ini dan password baru wajib diisi.' });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({ message: 'Password baru minimal 8 karakter.' });
    }
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    const valid = await bcrypt.compare(String(currentPassword), user.password);
    if (!valid) return res.status(401).json({ message: 'Password saat ini salah.' });
    const hashed = await bcrypt.hash(String(newPassword), 10);
    await prisma.user.update({ where: { id: req.userId }, data: { password: hashed } });
    res.json({ message: 'Password berhasil diperbarui.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
