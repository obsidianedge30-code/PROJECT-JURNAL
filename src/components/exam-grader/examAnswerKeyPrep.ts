import type { ExamAnswerKeyItem } from '../../types/pai';

export function extractMcqLetterClient(rawVal: string): string | null {
  const trimmed = rawVal.trim();
  if (!trimmed) return null;
  const direct = trimmed.match(/^\(?([A-Ea-e])\)?[\s.):\-/]?$/);
  if (direct) return direct[1].toUpperCase();
  const prefixed = trimmed.match(/^(?:pilihan|opsi|jawaban)?\s*\(?([A-Ea-e])\)?(?:[.)\-:\s]|$)/i);
  if (prefixed) {
    const candidate = prefixed[1].toUpperCase();
    if (trimmed.length === 1 || /^[\s(]*[A-Ea-e][).:\-\s]/.test(trimmed)) {
      return candidate;
    }
  }
  return null;
}

export function parseClientAnswerKeyText(rawText: string): ExamAnswerKeyItem[] {
  const map = new Map<number, ExamAnswerKeyItem>();
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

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
        const letter = extractMcqLetterClient(ans);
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
}

