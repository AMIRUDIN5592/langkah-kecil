import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import test from 'node:test';

import '../scripts/pdf-runtime.mjs';

function fixturePdf() {
  const stream = 'BT /F1 12 Tf 72 720 Td (Langkah kecil) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
    return offset;
  });
  const crossReference = pdf.length;
  pdf += 'xref\n0 6\n0000000000 65535 f \n';
  for (const offset of offsets) pdf += String(offset).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + crossReference + '\n%%EOF\n';
  return Buffer.from(pdf).toString('base64');
}

test('mesin PDF lokal mengirim teks dan nomor halaman melalui bridge', async () => {
  const messages = [];
  globalThis.ReactNativeWebView = { postMessage: (message) => messages.push(JSON.parse(message)) };
  try {
    await globalThis.extractLangkahPdf(fixturePdf(), 500, 10000);
    assert.deepEqual(messages, [{ index: 1, total: 1 }, { pages: [{ text: 'Langkah kecil' }] }]);
  } finally {
    delete globalThis.ReactNativeWebView;
  }
});
