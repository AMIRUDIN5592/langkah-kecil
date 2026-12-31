import assert from 'node:assert/strict';
import test from 'node:test';
import { strToU8, zipSync } from 'fflate';

import { extractWord } from '../src/docx.ts';
import { assertReadable } from '../src/documents.ts';

const word = (body: string) => zipSync({
  'word/document.xml': strToU8('<q:document xmlns:q="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><q:body>' + body + '</q:body></q:document>'),
});

test('DOCX menjaga urutan, entitas, dan pemisah halaman', () => {
  assert.deepEqual(extractWord(word(
    '<q:p><q:r><q:t>Baca &amp; hubungkan</q:t><q:br q:type="page"/><q:t>Catat hasil</q:t></q:r></q:p>',
  )), [{ text: 'Baca & hubungkan' }, { text: 'Catat hasil' }]);
});

test('DOCX panjang dipaginasi tanpa kehilangan kata', () => {
  const repeated = 'belajar '.repeat(800).trim();
  const pages = extractWord(word('<q:p><q:r><q:t>' + repeated + '</q:t></q:r></q:p>'));
  assert.ok(pages.length > 1);
  assert.equal(pages.map((page) => page.text).join(' '), repeated);
});

test('format salah dan PDF tanpa teks ditolak', () => {
  assert.throws(() => extractWord(new Uint8Array([12, 21])), /bukan format DOCX/);
  assert.throws(() => assertReadable([{ text: '' }]), /tidak berisi teks/);
});

test('XML dengan deklarasi DTD ditolak', () => {
  const archive = zipSync({ 'word/document.xml': strToU8('<!DOCTYPE document><document/>') });
  assert.throws(() => extractWord(archive), /Format XML/);
});
