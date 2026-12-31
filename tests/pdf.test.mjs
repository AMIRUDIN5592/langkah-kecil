import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

import '../scripts/pdf-runtime.mjs';

function buildPdf(objects, rootRef = '1 0 R', prefix = '') {
  let pdf = prefix + '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = Buffer.byteLength(pdf, 'latin1');
    pdf += (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
    return offset;
  });
  const crossReference = Buffer.byteLength(pdf, 'latin1');
  pdf += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
  for (const offset of offsets) pdf += String(offset).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root ' + rootRef + ' >>\nstartxref\n' + crossReference + '\n%%EOF\n';
  return pdf;
}

function fixturePdf(prefix = '') {
  const stream = 'BT /F1 12 Tf 72 720 Td (Langkah kecil) Tj ET';
  const pdf = buildPdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream',
  ], '1 0 R', prefix);
  return Buffer.from(pdf, 'latin1').toString('base64');
}

function brokenKidsPdf() {
  const s1 = 'BT /F1 12 Tf 72 720 Td (Halaman pertama) Tj ET';
  const s2 = 'BT /F1 12 Tf 72 720 Td (Halaman kedua) Tj ET';
  const pdf = buildPdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R null 5 0 R] /Count 4 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 6 0 R >> >> /Contents 4 0 R >>',
    '<< /Length ' + s1.length + ' >>\nstream\n' + s1 + '\nendstream',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 6 0 R >> >> /Contents 7 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + s2.length + ' >>\nstream\n' + s2 + '\nendstream',
  ]);
  return Buffer.from(pdf, 'latin1').toString('base64');
}

function circularWrongCountPdf() {
  const stream = 'BT /F1 12 Tf 72 720 Td (Tetap terbaca) Tj ET';
  const pdf = buildPdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 2 0 R] /Count 5 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream',
  ]);
  return Buffer.from(pdf, 'latin1').toString('base64');
}

function corruptTrailingUpdatePdf() {
  const base = buildPdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length 42 >>\nstream\nBT /F1 12 Tf 72 720 Td (Revisi aman) Tj ET\nendstream',
  ]);
  const badSuffix = '2 0 obj\n<< /Type /Pages /Kids [99 0 R] /Count 1 >>\nendobj\ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\nBROKEN\n%%EOF\n';
  return Buffer.from(base + badSuffix, 'latin1').toString('base64');
}

async function runWithRuntime(extractor, encoded) {
  const messages = [];
  const prev = globalThis.ReactNativeWebView;
  globalThis.ReactNativeWebView = { postMessage: (message) => messages.push(JSON.parse(message)) };
  try {
    await extractor(encoded, 500, 10000);
    return messages;
  } finally {
    if (prev === undefined) delete globalThis.ReactNativeWebView;
    else globalThis.ReactNativeWebView = prev;
  }
}

async function loadBundledExtractor() {
  const source = await readFile(new URL('../src/generated/pdf-runtime.ts', import.meta.url), 'utf8');
  const match = source.match(/^export default (".*");\s*$/s);
  assert.ok(match, 'src/generated/pdf-runtime.ts harus berisi string bundle');
  const bundleCode = JSON.parse(match[1]);
  const messages = [];
  const context = {
    console,
    atob: globalThis.atob,
    btoa: globalThis.btoa,
    setTimeout,
    clearTimeout,
    Blob,
    Response,
    Request,
    Headers,
    ReadableStream,
    TransformStream,
    WritableStream,
    DOMException,
    URL,
    URLSearchParams,
    queueMicrotask,
    crypto,
    TextDecoder,
    TextEncoder,
    AbortController,
    AbortSignal,
    Uint8Array,
    Int32Array,
    Uint16Array,
    Uint32Array,
    Float32Array,
    Float64Array,
    ArrayBuffer,
    DataView,
    Map,
    Set,
    WeakMap,
    WeakSet,
    Promise,
    Error,
    TypeError,
    structuredClone,
    ReactNativeWebView: { postMessage: (message) => messages.push(JSON.parse(message)) },
  };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(bundleCode, context);
  return {
    extract: context.extractLangkahPdf,
    messages,
  };
}

test('mesin PDF lokal mengirim teks dan nomor halaman melalui bridge', async () => {
  const messages = await runWithRuntime(globalThis.extractLangkahPdf, fixturePdf());
  assert.deepEqual(messages, [{ index: 1, total: 1 }, { pages: [{ text: 'Langkah kecil' }] }]);
});

test('bundle hasil build memulihkan PDF dengan /Kids berisi stream dan null', async () => {
  const { extract, messages } = await loadBundledExtractor();
  await extract(brokenKidsPdf(), 500, 10000);
  const result = messages.at(-1);
  assert.equal(result.error, undefined);
  assert.deepEqual(result.pages, [{ text: 'Halaman pertama' }, { text: 'Halaman kedua' }]);
});

test('bundle hasil build menangani /Count salah dan referensi melingkar pada /Kids', async () => {
  const { extract, messages } = await loadBundledExtractor();
  await extract(circularWrongCountPdf(), 500, 10000);
  const result = messages.at(-1);
  assert.equal(result.error, undefined);
  assert.deepEqual(result.pages, [{ text: 'Tetap terbaca' }]);
});

test('runtime memulihkan PDF dengan byte sampah sebelum header %PDF-', async () => {
  const messages = await runWithRuntime(globalThis.extractLangkahPdf, fixturePdf('sampah-header\n\x00\x01'));
  const result = messages.at(-1);
  assert.equal(result.error, undefined);
  assert.deepEqual(result.pages, [{ text: 'Langkah kecil' }]);
});

test('runtime memulihkan revisi sebelumnya saat update %%EOF terakhir rusak', async () => {
  const messages = await runWithRuntime(globalThis.extractLangkahPdf, corruptTrailingUpdatePdf());
  const result = messages.at(-1);
  assert.equal(result.error, undefined);
  assert.deepEqual(result.pages, [{ text: 'Revisi aman' }]);
});
