const jwt = require('jsonwebtoken');
const prisma = require('../db');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Anda harus login terlebih dahulu.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ message: 'Sesi tidak valid atau sudah berakhir. Silakan login kembali.' });
  }
}

// Loads the authenticated user, guarantees documents are only reachable by owner.
async function requireOwnDocument(req, res, next) {
  try {
    const documentId = parseInt(req.params.id, 10);
    const document = await prisma.document.findFirst({
      where: { id: documentId, userId: req.userId },
    });
    if (!document) return res.status(404).json({ message: 'Dokumen tidak ditemukan.' });
    req.document = document;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireAuth, requireOwnDocument };
