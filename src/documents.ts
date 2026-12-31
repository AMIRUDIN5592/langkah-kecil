export const maxBytes = 15 * 1024 * 1024;
export const maxPages = 500;
export const maxText = 2_000_000;

export type Page = { text: string };
export type Material = {
  id: string;
  title: string;
  format: 'PDF' | 'DOCX';
  pageCount: number;
  position: number;
  furthest: number;
  openedAt: number;
  goalId: string | null;
  notes: string;
};

export function visitPage(material: Material, requested: number, timestamp: number): Material {
  const position = Math.max(0, Math.min(Math.trunc(requested), material.pageCount - 1));
  return { ...material, position, furthest: Math.max(material.furthest, position), openedAt: timestamp };
}

export function readingPercent(material: Material) {
  return Math.floor(100 * (material.furthest + 1) / material.pageCount);
}

export function assertReadable(pages: Page[]) {
  if (!pages.length || !pages.some((page) => page.text.trim())) {
    throw new Error('Berkas tidak berisi teks yang bisa dibaca. Untuk pindaian, pilih PDF yang sudah di-OCR.');
  }
  if (pages.length > maxPages || pages.reduce((size, page) => size + page.text.length, 0) > maxText) {
    throw new Error('Materi terlalu panjang. Impor bagian yang lebih kecil, hingga 500 halaman.');
  }
}

export const samplePages: Page[] = [
  { text: 'Get to know aperture\n\nAperture controls the amount of light that reaches the camera sensor. A wide aperture can also make the background appear softer. Compare two shots of the same subject at different apertures while keeping your distance to the subject constant.\n\nPractice\nTake two photos of one object and change only the aperture.' },
  { text: 'Notice the direction of light\n\nPlace an object near a window. Move the camera so the light comes from the front, then from the side. Observe where the shadows fall and how the surface texture appears to change. Do not move the object while comparing the results.\n\nPractice\nChoose one direction that works well for your subject.' },
  { text: 'Simplify the frame\n\nCheck all four edges before taking a photograph. Shift your camera slightly if something draws attention away from the main subject. Leaving some open space can make a simple composition clearer.\n\nPractice\nPhotograph the same subject against two different backgrounds.' },
  { text: 'Choose a focus point\n\nDecide which detail should look sharpest. With a small object, you could choose the tip of a leaf or the edge of a cup. Review the picture afterward to check whether that detail is sharp.\n\nPractice\nCompare two photos with different focus points.' },
];
