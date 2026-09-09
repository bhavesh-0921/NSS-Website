// Minimal placeholder brochure PDF — replace client/public/brochure.pdf
// with the real Samvedna PDF when it's exported.
const fs = require('fs');
const path = require('path');

function esc(s) { return s.replace(/([()\\])/g, '\\$1'); }

const texts = [
  ['SAMVEDNA 2025-26', 36, 0, 760],
  ['NSS MMMUT - Annual Magazine', 18, 0, 715],
  ['Not Me But You', 14, 1, 660],
  ['This placeholder PDF stands in for the real magazine.', 12, 0, 560],
  ['Export the finished Samvedna issue and replace', 12, 0, 535],
  ['client/public/brochure.pdf  -  the site picks it up automatically.', 12, 0, 510],
];
const content = texts
  .map(([text, size, accent, y]) => {
    const color = accent ? '0.82 0.29 0.14 rg' : '0.2 0.17 0.43 rg';
    return `BT /${accent ? 'F2' : 'F1'} ${size} Tf ${color} 1 0 0 1 72 ${y} Tm (${esc(text)}) Tj ET`;
  })
  .join('\n');

const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
];

let pdf = '%PDF-1.4\n';
const offsets = [0];
objects.forEach((body, i) => {
  offsets.push(pdf.length);
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
});
const xrefStart = pdf.length;
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
offsets.slice(1).forEach((o) => { pdf += `${String(o).padStart(10, '0')} 00000 n \n`; });
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

const out = path.join(__dirname, '..', 'client', 'public', 'brochure.pdf');
fs.writeFileSync(out, pdf, 'binary');
console.log('wrote', out, pdf.length, 'bytes');
