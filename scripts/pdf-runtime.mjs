import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { WorkerMessageHandler } from 'pdfjs-dist/legacy/build/pdf.worker.mjs';

globalThis.pdfjsWorker = { WorkerMessageHandler };

const PDF_HEADER = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

function decodeBase64(encoded) {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function bytesToLatin1(bytes) {
  let out = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    const slice = bytes.subarray(index, Math.min(index + chunk, bytes.length));
    out += String.fromCharCode(...slice);
  }
  return out;
}

function latin1ToBytes(text) {
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) {
    bytes[index] = text.charCodeAt(index) & 0xff;
  }
  return bytes;
}

function findPdfHeaderOffset(bytes, limit = 8192) {
  const maxStart = Math.min(bytes.length - PDF_HEADER.length, limit);
  for (let start = 0; start <= maxStart; start += 1) {
    let match = true;
    for (let offset = 0; offset < PDF_HEADER.length; offset += 1) {
      if (bytes[start + offset] !== PDF_HEADER[offset]) {
        match = false;
        break;
      }
    }
    if (match) return start;
  }
  return -1;
}

function trimToPdfHeader(bytes) {
  const offset = findPdfHeaderOffset(bytes);
  return offset > 0 ? bytes.subarray(offset) : null;
}

function earlierEofSlices(bytes, maxCandidates = 3) {
  const text = bytesToLatin1(bytes);
  const positions = [];
  let cursor = text.lastIndexOf('%%EOF');
  if (cursor < 0) return [];
  while (positions.length < maxCandidates) {
    const prev = text.lastIndexOf('%%EOF', Math.max(0, cursor - 1));
    if (prev < 0 || cursor - 1 < 0) break;
    let end = prev + 5;
    while (end < bytes.length && (bytes[end] === 0x0d || bytes[end] === 0x0a)) end += 1;
    positions.push(end);
    cursor = prev;
  }
  return positions.map((end) => bytes.subarray(0, end));
}

function rebuildPdfPageTree(bytes) {
  const text = bytesToLatin1(bytes);
  const pageRefs = [];
  const seen = new Set();

  let maxObjNum = 0;
  const objHeaderRegex = /(?:^|[\r\n])(\d+)\s+(\d+)\s+obj\b/g;
  let headerMatch;
  while ((headerMatch = objHeaderRegex.exec(text)) !== null) {
    const num = Number(headerMatch[1]);
    if (Number.isInteger(num) && num > maxObjNum) maxObjNum = num;
  }

  const pageTypeRegex = /\/Type\s*\/Page(?![A-Za-z0-9])/g;
  let pageMatch;
  while ((pageMatch = pageTypeRegex.exec(text)) !== null) {
    const matchPos = pageMatch.index;
    const windowStart = Math.max(0, matchPos - 4096);
    const before = text.slice(windowStart, matchPos);
    const lastEndObj = before.lastIndexOf('endobj');
    const searchSlice = lastEndObj >= 0 ? before.slice(lastEndObj + 6) : before;
    let lastObj = null;
    const localHeaderRegex = /(?:^|[\r\n\s])(\d+)\s+(\d+)\s+obj\b/g;
    let localMatch;
    while ((localMatch = localHeaderRegex.exec(searchSlice)) !== null) {
      lastObj = { num: Number(localMatch[1]), gen: Number(localMatch[2]) };
    }
    if (!lastObj || !Number.isInteger(lastObj.num) || lastObj.num <= 0) continue;
    const key = `${lastObj.num} ${lastObj.gen}`;
    if (!seen.has(key)) {
      seen.add(key);
      pageRefs.push(`${lastObj.num} ${lastObj.gen} R`);
    }
  }

  if (!pageRefs.length) return null;

  const pagesObjNum = maxObjNum + 1;
  const catalogObjNum = maxObjNum + 2;
  const size = catalogObjNum + 1;

  let prevXrefOffset = null;
  const startXrefPos = text.lastIndexOf('startxref');
  if (startXrefPos >= 0) {
    const afterStartXref = text.slice(startXrefPos + 9).match(/^\s*(\d+)/);
    if (afterStartXref) {
      const candidateOffset = Number(afterStartXref[1]);
      if (Number.isInteger(candidateOffset) && candidateOffset >= 0 && candidateOffset + 4 <= text.length) {
        if (text.slice(candidateOffset, candidateOffset + 4) === 'xref') {
          prevXrefOffset = candidateOffset;
        }
      }
    }
  }

  let append = text.endsWith('\n') ? '' : '\n';
  const pagesOffset = bytes.length + append.length;
  append += `${pagesObjNum} 0 obj\n<< /Type /Pages /Kids [${pageRefs.join(' ')}] /Count ${pageRefs.length} >>\nendobj\n`;
  const catalogOffset = bytes.length + append.length;
  append += `${catalogObjNum} 0 obj\n<< /Type /Catalog /Pages ${pagesObjNum} 0 R >>\nendobj\n`;
  const xrefOffset = bytes.length + append.length;
  append += `xref\n${pagesObjNum} 2\n`;
  append += `${String(pagesOffset).padStart(10, '0')} 00000 n \n`;
  append += `${String(catalogOffset).padStart(10, '0')} 00000 n \n`;
  append += `trailer\n<< /Size ${size} /Root ${catalogObjNum} 0 R`;
  if (prevXrefOffset !== null) append += ` /Prev ${prevXrefOffset}`;
  append += ` >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const suffix = latin1ToBytes(append);
  const repaired = new Uint8Array(bytes.length + suffix.length);
  repaired.set(bytes, 0);
  repaired.set(suffix, bytes.length);
  return repaired;
}

async function extractPageText(page) {
  const content = await page.getTextContent();
  let text = '';
  let lastY = null;
  for (const item of content.items) {
    if (!('str' in item)) continue;
    const str = item.str;
    const currentY = Array.isArray(item.transform) ? item.transform[5] : null;
    if (text && lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 6 && !text.endsWith('\n')) {
      text += '\n';
    }
    if (str) {
      if (text && !text.endsWith('\n') && !text.endsWith(' ') && !str.startsWith(' ')) {
        text += ' ';
      }
      text += str;
    }
    if (item.hasEOL) {
      if (!text.endsWith('\n')) text += '\n';
      lastY = null;
    } else if (str) {
      lastY = currentY;
    }
  }
  const trimmed = text.trim();
  if (trimmed) return trimmed;

  try {
    const annotations = await page.getAnnotations();
    const parts = [];
    for (const annotation of annotations) {
      const value = annotation?.contentsObj?.str || annotation?.contents || annotation?.fieldValue;
      if (typeof value === 'string' && value.trim()) {
        parts.push(value.trim());
      } else if (Array.isArray(value)) {
        for (const entry of value) {
          if (typeof entry === 'string' && entry.trim()) parts.push(entry.trim());
        }
      }
    }
    return parts.join('\n').trim();
  } catch {
    return '';
  }
}

class LimitError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LimitError';
  }
}

async function extractWithPdfJs(bytes, pageLimit, textLimit, postProgress) {
  const documentTask = getDocument({
    data: bytes.slice(),
    password: '',
    isEvalSupported: false,
    useWasm: false,
    useSystemFonts: false,
    disableFontFace: true,
    disableAutoFetch: true,
    disableRange: true,
    disableStream: true,
    stopAtErrors: false,
  });

  try {
    const pdf = await documentTask.promise;
    if (pdf.numPages > pageLimit) throw new LimitError('PDF melebihi batas 500 halaman.');
    const pages = [];
    let totalTextLength = 0;
    let failedPages = 0;
    let firstError = null;
    for (let index = 1; index <= pdf.numPages; index += 1) {
      let page = null;
      try {
        page = await pdf.getPage(index);
        const text = await extractPageText(page);
        totalTextLength += text.length;
        if (totalTextLength > textLimit) throw new LimitError('Teks PDF terlalu panjang untuk satu impor.');
        pages.push({ text });
      } catch (error) {
        if (error instanceof LimitError || error?.name === 'PasswordException') throw error;
        failedPages += 1;
        if (!firstError) firstError = error;
        pages.push({ text: '' });
      } finally {
        if (page) {
          try { page.cleanup(); } catch {}
        }
      }
      if (index === pdf.numPages || index % 10 === 0) postProgress(index, pdf.numPages);
    }
    return { pages, failedPages, totalTextLength, firstError };
  } finally {
    await documentTask.destroy();
  }
}

function isBetterResult(candidate, current) {
  if (!candidate) return false;
  if (!current) return true;
  const candidateReadable = candidate.pages.filter((page) => page.text.trim().length > 0).length;
  const currentReadable = current.pages.filter((page) => page.text.trim().length > 0).length;
  if (candidateReadable !== currentReadable) return candidateReadable > currentReadable;
  if (candidate.totalTextLength !== current.totalTextLength) return candidate.totalTextLength > current.totalTextLength;
  return candidate.failedPages < current.failedPages;
}

function formatError(error) {
  if (error?.name === 'PasswordException') {
    return 'PDF terkunci dengan kata sandi. Buka kunci PDF terlebih dahulu.';
  }
  if (error instanceof LimitError) {
    return error.message;
  }
  return 'PDF rusak atau formatnya tidak didukung. Coba simpan ulang PDF atau ekspor ulang sebelum diimpor.';
}

globalThis.extractLangkahPdf = async (encoded, pageLimit, textLimit) => {
  const post = (message) => globalThis.ReactNativeWebView.postMessage(JSON.stringify(message));
  const postProgress = (index, total) => post({ index, total });

  let rawBytes;
  try {
    rawBytes = decodeBase64(encoded);
  } catch {
    post({ error: 'Berkas PDF tidak dapat dibaca.' });
    return;
  }

  let bestResult = null;
  let lastError = null;

  try {
    const result = await extractWithPdfJs(rawBytes, pageLimit, textLimit, postProgress);
    bestResult = result;
    if (result.failedPages === 0 && result.totalTextLength > 0) {
      post({ pages: result.pages });
      return;
    }
  } catch (error) {
    if (error?.name === 'PasswordException' || error instanceof LimitError) {
      post({ error: formatError(error) });
      return;
    }
    lastError = error;
  }

  const candidates = [];
  const trimmed = trimToPdfHeader(rawBytes);
  if (trimmed) {
    candidates.push(trimmed);
    const repairedTrimmed = rebuildPdfPageTree(trimmed);
    if (repairedTrimmed) candidates.push(repairedTrimmed);
  }
  const repaired = rebuildPdfPageTree(rawBytes);
  if (repaired) candidates.push(repaired);
  for (const slice of earlierEofSlices(trimmed || rawBytes)) {
    candidates.push(slice);
  }

  for (const candidate of candidates) {
    try {
      const result = await extractWithPdfJs(candidate, pageLimit, textLimit, postProgress);
      if (isBetterResult(result, bestResult)) bestResult = result;
      if (result.failedPages === 0 && result.totalTextLength > 0) {
        post({ pages: result.pages });
        return;
      }
    } catch (error) {
      if (error?.name === 'PasswordException' || error instanceof LimitError) {
        post({ error: formatError(error) });
        return;
      }
      if (!lastError) lastError = error;
    }
  }

  if (bestResult && bestResult.totalTextLength > 0) {
    post({ pages: bestResult.pages });
    return;
  }
  if (bestResult && bestResult.pages.length > 0 && bestResult.failedPages < bestResult.pages.length) {
    post({ error: 'Berkas tidak berisi teks yang bisa dibaca. Untuk pindaian, pilih PDF yang sudah di-OCR.' });
    return;
  }
  post({ error: formatError(bestResult?.firstError || lastError) });
};
