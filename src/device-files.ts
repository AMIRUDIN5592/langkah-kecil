import { File, Paths } from 'expo-file-system';

import { assertReadable, type Page } from './documents';

function documentFile(id: string) {
  if (!/^[a-zA-Z0-9-]+$/.test(id)) throw new Error('Identitas dokumen tidak valid.');
  return new File(Paths.document, 'lk-document-' + id + '.json');
}

export async function writePages(id: string, pages: Page[]) {
  assertReadable(pages);
  const file = documentFile(id);
  file.create();
  try {
    await file.write(JSON.stringify(pages));
  } catch (error) {
    if (file.exists) file.delete();
    throw error;
  }
}

export async function loadPages(id: string): Promise<Page[]> {
  const raw: unknown = JSON.parse(await documentFile(id).text());
  if (!Array.isArray(raw) || !raw.every((page) => typeof page?.text === 'string')) {
    throw new Error('Teks materi tidak dapat dibaca.');
  }
  return raw;
}

export function deletePages(id: string) {
  const file = documentFile(id);
  if (file.exists) file.delete();
}
