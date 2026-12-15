// Generates a small valid PDF with extractable text, used for local
// end-to-end verification of the upload + extraction pipeline.
import fs from 'fs';

const sentences = [
  'StudyBuddy test document about photosynthesis.',
  'Photosynthesis is the process used by plants to convert light energy into chemical energy.',
  'Chlorophyll inside the chloroplasts absorbs sunlight most strongly in the blue and red spectrum.',
  'The light dependent reactions occur in the thylakoid membrane and produce ATP and NADPH.',
  'The Calvin cycle uses ATP and NADPH to fix carbon dioxide into glucose molecules.',
  'Stomata regulate gas exchange and water loss in plant leaves.',
  'Respiration converts glucose back into usable energy for cellular processes.',
  'This material will be used to verify AI summary, quiz, and flashcard generation.',
];

const content = `BT /F1 12 Tf 14 TL\n72 760 Td\n` + sentences.map((s) => `(${s}) Tj T*`).join('\n') + '\nET\n';

const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
  `<< /Length ${content.length} >>\nstream\n${content}endstream`,
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
];

let pdf = '%PDF-1.4\n';
const offsets = [];
objects.forEach((body, i) => {
  offsets.push(pdf.length);
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
});
const xrefStart = pdf.length;
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
offsets.forEach((off) => {
  pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
});
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

fs.writeFileSync(new URL('./test-sample.pdf', import.meta.url), pdf, 'latin1');
console.log('test-sample.pdf written,', pdf.length, 'bytes');
