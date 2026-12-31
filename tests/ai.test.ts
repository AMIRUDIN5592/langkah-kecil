import assert from 'node:assert/strict';
import test from 'node:test';

import { detectLanguage, makePrompt, sourcePages, splitSource } from '../src/ai.ts';

test('deteksi bahasa sumber berjalan tanpa jaringan', () => {
  assert.equal(detectLanguage('As the light moves across a subject, shadows change the way we see texture. Photograph the same subject twice and compare the two images side by side.').code, 'eng');
  assert.equal(detectLanguage('Setelah selesai membaca, catat satu hal yang kamu pelajari. Pilih tindakan yang mudah dilakukan dan ulangi kebiasaan itu selama beberapa hari.').code, 'ind');
});

test('ringkasan halaman hanya menyertakan halaman aktif', () => {
  const pages = [{ text: 'Alfa' }, { text: 'Beta' }, { text: 'Gama' }];
  const prompt = makePrompt('page', 'Contoh', sourcePages(pages, 1, false));
  assert.match(prompt, /\[Halaman 2\]\nBeta/);
  assert.doesNotMatch(prompt, /Alfa|Gama/);
  assert.equal(sourcePages(pages, 1, true).length, 3);
});

test('dokumen panjang dibagi tanpa mengubah rujukan halaman', () => {
  const batches = splitSource([{ number: 4, text: 'abcdefgh' }, { number: 5, text: 'ijkl' }], 6);
  assert.deepEqual(batches.flat(), [
    { number: 4, text: 'abcdef' }, { number: 4, text: 'gh' }, { number: 5, text: 'ijkl' },
  ]);
  assert.ok(batches.every((batch) => batch.reduce((size, page) => size + page.text.length, 0) <= 6));
});

test('panggilan API menangani saldo tidak cukup tanpa mengembalikan respons mentah', async (context) => {
  const fetch = context.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 402 }));
  const { runDeepSeek } = await import('../src/ai.ts');
  await assert.rejects(runDeepSeek('unit-test-key', 'page', 'Materi', [{ number: 1, text: 'Isi contoh' }],
    new AbortController().signal, () => {}), /Saldo akun DeepSeek/);
  assert.equal(fetch.mock.calls.length, 1);
  assert.equal(fetch.mock.calls[0].arguments[0], 'https://api.deepseek.com/chat/completions');
});
