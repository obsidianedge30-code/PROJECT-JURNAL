import heicConvert from 'heic-convert';

export interface ServerAnswerKeyItem {
  number: number;
  answer: string;
  questionType: 'pg' | 'isian' | 'uraian';
}

export const extractMcqLetter = (rawVal: string): string | null => {
  const trimmed = rawVal.trim();
  if (!trimmed) return null;
  const direct = trimmed.match(/^\(?([A-Ea-e])\)?[\s.):\-/]?$/);
  if (direct) return direct[1].toUpperCase();
  const prefixed = trimmed.match(/^(?:pilihan|opsi|jawaban)?\s*\(?([A-Ea-e])\)?(?:[.)\-:\s]|$)/i);
  if (prefixed) {
    const candidate = prefixed[1].toUpperCase();
    // Only treat as MCQ letter if the string isn't a long Indonesian word starting with A-E
    if (trimmed.length === 1 || /^[\s(]*[A-Ea-e][).:\-\s]/.test(trimmed)) {
      return candidate;
    }
  }
  return null;
};

export const parseAnswerKeyItemsFromText = (rawText: string): ServerAnswerKeyItem[] => {
  const map = new Map<number, ServerAnswerKeyItem>();
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  // Coba pola per token ber-nomor (mis: "1.A 2.B 3.C" atau per baris "1. Jawaban")
  const lines = normalized.split(/\n+/);
  const multiPerLineRegex = /(?:^|[\s,;|])(\d{1,3})\s*[.):\-=]?\s*([A-Ea-e])(?=$|[\s,;|.])/g;

  for (const line of lines) {
    const cleanLine = line.trim();
    if (!cleanLine) continue;

    const matches = Array.from(cleanLine.matchAll(multiPerLineRegex));
    if (matches.length >= 2) {
      for (const m of matches) {
        const num = Number(m[1]);
        if (num >= 1 && num <= 200) {
          map.set(num, {
            number: num,
            answer: m[2].toUpperCase(),
            questionType: 'pg',
          });
        }
      }
      continue;
    }

    const singleLineMatch = cleanLine.match(/^(\d{1,3})\s*[.):\-=]\s*(.+)$/);
    if (singleLineMatch) {
      const num = Number(singleLineMatch[1]);
      const ans = singleLineMatch[2].trim().slice(0, 160);
      if (num >= 1 && num <= 200 && ans) {
        const letter = extractMcqLetter(ans);
        map.set(num, {
          number: num,
          answer: letter && ans.length <= 4 ? letter : ans,
          questionType: letter ? 'pg' : ans.length > 35 ? 'uraian' : 'isian',
        });
      }
      continue;
    }

    if (matches.length === 1) {
      const num = Number(matches[0][1]);
      if (num >= 1 && num <= 200) {
        map.set(num, {
          number: num,
          answer: matches[0][2].toUpperCase(),
          questionType: 'pg',
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => a.number - b.number);
};

export const normalizeExamImageForGemini = async (
  fileBuffer: Buffer,
  normalizedMime: string,
  cleanB64: string
): Promise<{ mimeType: string; data: string }> => {
  if (normalizedMime === 'image/heic' || normalizedMime === 'image/heif') {
    try {
      const converted = await heicConvert({
        buffer: fileBuffer,
        format: 'JPEG',
        quality: 0.9,
      });
      return {
        mimeType: 'image/jpeg',
        data: Buffer.from(converted).toString('base64'),
      };
    } catch {
      // Fallback ke dukungan native HEIC/HEIF milik Gemini jika konverter mengalami varian tertentu
      return { mimeType: normalizedMime, data: cleanB64 };
    }
  }

  if (
    normalizedMime === 'image/jpeg' ||
    normalizedMime === 'image/png' ||
    normalizedMime === 'image/webp'
  ) {
    return { mimeType: normalizedMime, data: cleanB64 };
  }

  return { mimeType: normalizedMime, data: cleanB64 };
};
