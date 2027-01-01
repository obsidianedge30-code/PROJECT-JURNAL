import { decodeXmlEntities, extractZipEntries } from './documentZip.ts';
import { MAX_TEXT_CHARS } from '../config.ts';

export function extractTextFromXlsx(buffer: Buffer): string {
  const entries = extractZipEntries(buffer);

  // Parse sharedStrings.xml if present
  const sharedStrings: string[] = [];
  const sharedStringsBuf = entries.get('xl/sharedStrings.xml');
  if (sharedStringsBuf) {
    const xml = sharedStringsBuf.toString('utf8');
    const siMatches = xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g);
    for (const m of siMatches) {
      const inner = m[1];
      const parts: string[] = [];
      for (const tMatch of inner.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)) {
        parts.push(decodeXmlEntities(tMatch[1]));
      }
      sharedStrings.push(parts.join(''));
    }
  }

  // Resolve sheet names from xl/workbook.xml
  const sheetNames: string[] = [];
  const workbookBuf = entries.get('xl/workbook.xml');
  if (workbookBuf) {
    const wbXml = workbookBuf.toString('utf8');
    for (const sMatch of wbXml.matchAll(/<sheet\b[^>]*\bname="([^"]+)"[^>]*>/g)) {
      sheetNames.push(decodeXmlEntities(sMatch[1]));
    }
  }

  const sheetPaths = Array.from(entries.keys())
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k))
    .sort((a, b) => {
      const na = Number(a.match(/sheet(\d+)\.xml/)?.[1] || 0);
      const nb = Number(b.match(/sheet(\d+)\.xml/)?.[1] || 0);
      return na - nb;
    });

  if (sheetPaths.length === 0) {
    throw new Error('File Excel (.xlsx) tidak memiliki lembar kerja yang dapat dibaca.');
  }

  const outputSections: string[] = [];
  sheetPaths.forEach((sheetPath, idx) => {
    const sheetBuf = entries.get(sheetPath);
    if (!sheetBuf) return;
    const sheetXml = sheetBuf.toString('utf8');
    const sheetTitle = sheetNames[idx] || `Sheet ${idx + 1}`;
    const rowsOutput: string[] = [];

    for (const rowMatch of sheetXml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const rowXml = rowMatch[1];
      const cellValues: string[] = [];

      for (const cellMatch of rowXml.matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
        const attrs = cellMatch[1];
        const cellInner = cellMatch[2];
        const refMatch = attrs.match(/\br="([A-Z]+)\d+"/);
        const typeMatch = attrs.match(/\bt="([^"]+)"/);
        const cellType = typeMatch ? typeMatch[1] : '';
        const colRef = refMatch ? refMatch[1] : '';

        let val = '';
        if (cellType === 'inlineStr') {
          const isParts: string[] = [];
          for (const tMatch of cellInner.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)) {
            isParts.push(decodeXmlEntities(tMatch[1]));
          }
          val = isParts.join('');
        } else {
          const vMatch = cellInner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
          if (vMatch) {
            const rawVal = decodeXmlEntities(vMatch[1]);
            if (cellType === 's') {
              const sIdx = Number(rawVal);
              val = Number.isInteger(sIdx) && sIdx >= 0 && sIdx < sharedStrings.length ? sharedStrings[sIdx] : rawVal;
            } else {
              val = rawVal;
            }
          }
        }

        const cleaned = val.replace(/\s+/g, ' ').trim();
        if (cleaned) {
          cellValues.push(colRef ? `${colRef}:${cleaned}` : cleaned);
        }
      }

      if (cellValues.length > 0) {
        rowsOutput.push(cellValues.join(' | '));
      }
    }

    if (rowsOutput.length > 0) {
      outputSections.push(`=== ${sheetTitle} ===\n${rowsOutput.join('\n')}`);
    }
  });

  return outputSections.join('\n\n').slice(0, MAX_TEXT_CHARS);
}

export function extractTextFromPptx(buffer: Buffer): string {
  const entries = extractZipEntries(buffer);
  const slidePaths = Array.from(entries.keys())
    .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)\.xml/)?.[1] || 0);
      const nb = Number(b.match(/slide(\d+)\.xml/)?.[1] || 0);
      return na - nb;
    });

  if (slidePaths.length === 0) {
    throw new Error('File PowerPoint (.pptx) tidak memiliki slide yang dapat dibaca.');
  }

  const outputSections: string[] = [];
  slidePaths.forEach((slidePath, idx) => {
    const slideBuf = entries.get(slidePath);
    if (!slideBuf) return;
    const slideXml = slideBuf.toString('utf8');
    const paragraphs: string[] = [];

    for (const pMatch of slideXml.matchAll(/<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g)) {
      const pXml = pMatch[1];
      const textParts: string[] = [];
      for (const tMatch of pXml.matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)) {
        textParts.push(decodeXmlEntities(tMatch[1]));
      }
      const line = textParts.join('').replace(/\s+/g, ' ').trim();
      if (line) paragraphs.push(line);
    }

    const slideNumMatch = slidePath.match(/slide(\d+)\.xml/);
    const notesPath = slideNumMatch ? `ppt/notesSlides/notesSlide${slideNumMatch[1]}.xml` : '';
    const notesBuf = notesPath ? entries.get(notesPath) : undefined;
    const noteLines: string[] = [];
    if (notesBuf) {
      const notesXml = notesBuf.toString('utf8');
      for (const tMatch of notesXml.matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)) {
        const cleaned = decodeXmlEntities(tMatch[1]).replace(/\s+/g, ' ').trim();
        if (cleaned && !/^\d+$/.test(cleaned)) noteLines.push(cleaned);
      }
    }

    if (paragraphs.length > 0 || noteLines.length > 0) {
      const slideHeader = `=== Slide ${idx + 1} ===`;
      const body = paragraphs.join('\n');
      const notes = noteLines.length > 0 ? `\n[Catatan: ${noteLines.join(' ')}]` : '';
      outputSections.push(`${slideHeader}\n${body}${notes}`);
    }
  });

  return outputSections.join('\n\n').slice(0, MAX_TEXT_CHARS);
}
