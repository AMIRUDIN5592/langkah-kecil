import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { WorkerMessageHandler } from 'pdfjs-dist/legacy/build/pdf.worker.mjs';

globalThis.pdfjsWorker = { WorkerMessageHandler };

globalThis.extractLangkahPdf = async (encoded, pageLimit, textLimit) => {
  const post = (message) => globalThis.ReactNativeWebView.postMessage(JSON.stringify(message));
  const documentTask = getDocument({
    data: Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0)),
    isEvalSupported: false,
    useWasm: false,
    useSystemFonts: false,
    disableFontFace: true,
    disableAutoFetch: true,
    disableRange: true,
    disableStream: true,
  });

  try {
    const pdf = await documentTask.promise;
    if (pdf.numPages > pageLimit) throw new Error('PDF melebihi batas 500 halaman.');
    const pages = [];
    let length = 0;
    for (let index = 1; index <= pdf.numPages; index += 1) {
      const page = await pdf.getPage(index);
      const content = await page.getTextContent();
      const text = content.items.flatMap((item) =>
        'str' in item ? [item.str + (item.hasEOL ? '\n' : ' ')] : [],
      ).join('').trim();
      length += text.length;
      if (length > textLimit) throw new Error('Teks PDF terlalu panjang untuk satu impor.');
      pages.push({ text });
      page.cleanup();
      if (index === pdf.numPages || index % 10 === 0) post({ index, total: pdf.numPages });
    }
    post({ pages });
  } catch (error) {
    post({
      error: error.name === 'PasswordException'
        ? 'PDF terkunci. Buka kunci PDF terlebih dahulu.'
        : error.name === 'InvalidPDFException' ? 'PDF rusak atau tidak dapat dibuka.' : error.message,
    });
  } finally {
    await documentTask.destroy();
  }
};
