// PDF text extraction with OCR fallback for scanned documents.
// - Text PDFs: pdf-parse extracts text directly.
// - Scanned/image PDFs: pages are rasterized (pdf-to-img) and read with
//   Tesseract.js OCR. Both libraries are optional dependencies; when absent the
//   document is marked failed with a clear message instead of crashing.

const MIN_TEXT_LENGTH = 200; // below this, treat as scanned and try OCR
const OCR_PAGE_LIMIT = 8;

async function extractText(buffer) {
  let text = '';
  let method = 'pdf-parse';
  try {
    const pdfParse = require('pdf-parse');
    const data = await pdfParse(buffer);
    text = (data.text || '').trim();
  } catch (err) {
    throw new Error(`PDF gagal dibaca: ${err.message}`);
  }

  if (text.length >= MIN_TEXT_LENGTH) {
    return { text, method };
  }

  const ocrText = await runOcr(buffer);
  if (ocrText.trim().length > text.length) {
    return { text: ocrText.trim(), method: 'ocr' };
  }
  if (!text) {
    throw new Error(
      'Tidak dapat menemukan teks pada PDF ini. Pastikan PDF berisi teks, atau hasil scan yang jelas.'
    );
  }
  return { text, method };
}

async function runOcr(buffer) {
  let pdfToImg;
  let tesseract;
  try {
    pdfToImg = require('pdf-to-img');
  } catch {
    throw new Error('PDF ini tampaknya hasil scan dan membutuhkan OCR, namun modul OCR belum terpasang.');
  }
  try {
    tesseract = require('tesseract.js');
  } catch {
    throw new Error('Modul tesseract.js belum terpasang sehingga OCR tidak dapat dijalankan.');
  }

  const { pdf } = pdfToImg;
  const doc = await pdf(buffer, { scale: 2 });
  let out = '';
  let page = 0;
  for await (const image of doc) {
    if (page >= OCR_PAGE_LIMIT) break;
    page += 1;
    out += await recognize(tesseract, image);
  }
  return out;
}

async function recognize(tesseract, imageBuffer) {
  const worker = await tesseract.createWorker('eng');
  try {
    const result = await worker.recognize(imageBuffer);
    return result.data.text || '';
  } finally {
    await worker.terminate();
  }
}

module.exports = { extractText };
