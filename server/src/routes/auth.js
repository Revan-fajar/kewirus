const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../db');
const { requireAuth } = require('../middleware/auth');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    const errors = [];
    if (!name || String(name).trim().length < 2) errors.push('Nama minimal 2 karakter.');
    if (!email || !EMAIL_RE.test(String(email))) errors.push('Format email tidak valid.');
    if (!password || String(password).length < 8) errors.push('Password minimal 8 karakter.');
    if (errors.length) return res.status(400).json({ message: errors.join(' ') });

    const normalizedEmail = String(email).toLowerCase().trim();
    const exists = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (exists) return res.status(409).json({ message: 'Email sudah terdaftar. Silakan login.' });

    const hashed = await bcrypt.hash(String(password), 10);
    const user = await prisma.user.create({
      data: { name: String(name).trim(), email: normalizedEmail, password: hashed },
    });
    res.status(201).json({ token: signToken(user.id), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ message: 'Email dan password wajib diisi.' });
    const user = await prisma.user.findUnique({ where: { email: String(email).toLowerCase().trim() } });
    if (!user) return res.status(401).json({ message: 'Email atau password salah.' });
    const valid = await bcrypt.compare(String(password), user.password);
    if (!valid) return res.status(401).json({ message: 'Email atau password salah.' });
    res.json({ token: signToken(user.id), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
