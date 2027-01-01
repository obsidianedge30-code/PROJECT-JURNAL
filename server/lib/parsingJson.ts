export function parseJsonFromModel<T>(rawText: string): T {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  cleaned = cleaned.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ');
  return JSON.parse(cleaned) as T;
}

export function salvageTruncatedBookJson(rawText: string): {
  bookTitle?: string;
  authorOrPublisher?: string;
  detectedGradeLevel?: string;
  bookSummary?: string;
  chapters: Array<Record<string, unknown>>;
} | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ');

  const chaptersIdx = cleaned.search(/"chapters"\s*:\s*\[/);
  if (chaptersIdx < 0) return null;

  const arrStart = cleaned.indexOf('[', chaptersIdx);
  if (arrStart < 0) return null;

  const titleMatch = cleaned.match(/"bookTitle"\s*:\s*"((?:\\.|[^"\\])*)"/);
  const authorMatch = cleaned.match(/"authorOrPublisher"\s*:\s*"((?:\\.|[^"\\])*)"/);
  const gradeMatch = cleaned.match(/"detectedGradeLevel"\s*:\s*"(7|8|9)"/);
  const summaryMatch = cleaned.match(/"bookSummary"\s*:\s*"((?:\\.|[^"\\])*)"/);

  const decodeStr = (m: RegExpMatchArray | null): string | undefined => {
    if (!m) return undefined;
    try {
      return JSON.parse(`"${m[1]}"`) as string;
    } catch {
      return m[1];
    }
  };

  const chapters: Array<Record<string, unknown>> = [];
  let inString = false;
  let escape = false;
  let depth = 0;
  let objStart = -1;

  for (let i = arrStart + 1; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === '\\') {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === '{') {
      if (depth === 0) objStart = i;
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0 && objStart >= 0) {
        const slice = cleaned.slice(objStart, i + 1);
        try {
          const parsedObj = JSON.parse(slice) as Record<string, unknown>;
          chapters.push(parsedObj);
        } catch {
          // Lewati objek yang tidak valid
        }
        objStart = -1;
      }
    } else if (ch === ']' && depth === 0) {
      break;
    }
  }

  if (chapters.length === 0) return null;

  return {
    bookTitle: decodeStr(titleMatch),
    authorOrPublisher: decodeStr(authorMatch),
    detectedGradeLevel: gradeMatch?.[1],
    bookSummary: decodeStr(summaryMatch),
    chapters,
  };
}

