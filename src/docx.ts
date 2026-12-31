import { strFromU8, unzipSync } from 'fflate';
import { SaxesParser } from 'saxes';

import { assertReadable, maxText, type Page } from './documents.ts';

const wordNamespaces = new Set([
  'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  'http://purl.oclc.org/ooxml/wordprocessingml/main',
]);
const pageLength = 1800;

function makePages(sections: string[]): Page[] {
  const pages: Page[] = [];
  for (const section of sections) {
    let rest = section.trim();
    while (rest.length > pageLength) {
      const space = rest.lastIndexOf(' ', pageLength);
      const cut = space > pageLength / 2 ? space : pageLength;
      pages.push({ text: rest.slice(0, cut).trim() });
      rest = rest.slice(cut).trimStart();
    }
    if (rest) pages.push({ text: rest });
  }
  return pages;
}

export function extractWord(data: Uint8Array): Page[] {
  if (data[0] !== 0x50 || data[1] !== 0x4b) {
    throw new Error('Berkas Word terkunci, rusak, atau bukan format DOCX.');
  }
  const xml = unzipSync(data, {
    filter: (entry) => entry.name === 'word/document.xml' && entry.originalSize <= 8 * 1024 * 1024,
  })['word/document.xml'];
  if (!xml) throw new Error('Isi DOCX tidak dapat dibuka atau terlalu besar.');

  const sections: string[] = [];
  let current = '';
  let inText = false;
  let length = 0;
  const parser = new SaxesParser({ xmlns: true });
  function append(text: string) {
    length += text.length;
    if (length > maxText) throw new Error('Isi dokumen terlalu panjang.');
    current += text;
  }

  parser.on('doctype', () => { throw new Error('Format XML dokumen tidak didukung.'); });
  parser.on('opentag', (tag) => {
    if (!wordNamespaces.has(tag.uri)) return;
    if (tag.local === 't') inText = true;
    if (tag.local === 'tab') append(' ');
    if (tag.local !== 'br') return;
    const type = Object.values(tag.attributes).find((attribute) => attribute.local === 'type');
    if (type?.value === 'page') {
      sections.push(current);
      current = '';
    } else {
      append('\n');
    }
  });
  parser.on('text', (text) => { if (inText) append(text); });
  parser.on('closetag', (tag) => {
    if (!wordNamespaces.has(tag.uri)) return;
    if (tag.local === 't') inText = false;
    if (tag.local === 'p') append('\n\n');
  });
  parser.write(strFromU8(xml)).close();
  const pages = makePages([...sections, current]);
  assertReadable(pages);
  return pages;
}
