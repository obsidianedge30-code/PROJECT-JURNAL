import { ALLOWED_PAI_ELEMENTS } from './contentCore.ts';
import { parseJsonFromModel, salvageTruncatedBookJson } from './parsing.ts';
import type { AnalyzedTextbookResponse, TextbookChapterOutput } from './lkpdEngine.ts';

export function sanitizeAnalyzedBookResult(
  rawText: string,
  ctx: { fileName: string; fileSizeBytes: number; gradeHint: string; isAlQuranOnly: boolean; subjectHint: string }
): AnalyzedTextbookResponse | null {
  const { fileName, fileSizeBytes, gradeHint, isAlQuranOnly, subjectHint } = ctx;
  if (!rawText.trim()) return null;
  type ParsedShape = {
    bookTitle?: string;
    authorOrPublisher?: string;
    detectedGradeLevel?: string;
    bookSummary?: string;
    chapters?: Array<{
      kdCode?: string;
      topicTitle?: string;
      semester?: string;
      elementPai?: string;
      competencyBasic?: string;
      indicators?: string;
      subMaterials?: string;
      pageRange?: string;
      allocationJp?: number;
    }>;
  };
  let parsed: ParsedShape;
  try {
    parsed = parseJsonFromModel<ParsedShape>(rawText);
  } catch (jsonErr) {
    const salvaged = salvageTruncatedBookJson(rawText);
    if (!salvaged) {
      throw jsonErr;
    }
    parsed = salvaged as ParsedShape;
  }

  const rawChapters = Array.isArray(parsed.chapters) ? parsed.chapters : [];
  const cleanChapters: TextbookChapterOutput[] = [];

  rawChapters.forEach((ch, idx) => {
    if (!ch || typeof ch.topicTitle !== 'string') return;
    const cleanTitle = ch.topicTitle.replace(/\s+/g, ' ').trim().slice(0, 160);
    if (!cleanTitle) return;

    const sem: 'Ganjil' | 'Genap' =
      ch.semester === 'Genap'
        ? 'Genap'
        : ch.semester === 'Ganjil'
          ? 'Ganjil'
          : idx < Math.ceil(rawChapters.length / 2)
            ? 'Ganjil'
            : 'Genap';

    const el: (typeof ALLOWED_PAI_ELEMENTS)[number] = isAlQuranOnly
      ? 'Umum'
      : (ALLOWED_PAI_ELEMENTS as readonly string[]).includes(ch.elementPai || '')
        ? (ch.elementPai as (typeof ALLOWED_PAI_ELEMENTS)[number])
        : "Al-Qur'an dan Hadis";

    const jpNum = Number(ch.allocationJp);
    const allocationJp = Number.isFinite(jpNum)
      ? Math.max(1, Math.min(60, Math.round(jpNum)))
      : 6;

    const cleanKd = String(ch.kdCode || '').trim().slice(0, 30) || `Bab ${idx + 1}`;
    const cleanKdDesc =
      String(ch.competencyBasic || '').trim().slice(0, 800) ||
      `Memahami dan menerapkan materi ${cleanTitle}.`;
    const cleanIndicators =
      String(ch.indicators || '').trim().slice(0, 1500) ||
      `1. Menjelaskan konsep utama ${cleanTitle}.\n2. Mempraktikkan nilai dan keterampilan pada materi ${cleanTitle}.`;
    const cleanSubMaterials = String(ch.subMaterials || '').trim().slice(0, 1500);
    const cleanPageRange = String(ch.pageRange || '').trim().slice(0, 40);

    cleanChapters.push({
      kdCode: cleanKd,
      topicTitle: cleanTitle,
      semester: sem,
      elementPai: el,
      competencyBasic: cleanKdDesc,
      indicators: cleanIndicators,
      subMaterials: cleanSubMaterials,
      pageRange: cleanPageRange,
      allocationJp,
    });
  });

  if (cleanChapters.length === 0) return null;

  const resolvedGrade: '7' | '8' | '9' =
    gradeHint === '7' || gradeHint === '8' || gradeHint === '9'
      ? gradeHint
      : parsed.detectedGradeLevel === '8' || parsed.detectedGradeLevel === '9'
        ? parsed.detectedGradeLevel
        : '7';

  const baseFileName = fileName.replace(/\.[a-z0-9]{1,8}$/i, '').slice(0, 160);
  const cleanTitle =
    String(parsed.bookTitle || '').trim().slice(0, 160) ||
    baseFileName ||
    'Buku Ajar';

  return {
    bookTitle: cleanTitle,
    authorOrPublisher: String(parsed.authorOrPublisher || '').trim().slice(0, 140),
    detectedGradeLevel: resolvedGrade,
    detectedSubject: subjectHint,
    bookSummary: String(parsed.bookSummary || '').trim().slice(0, 800),
    fileSizeBytes,
    chapters: cleanChapters.slice(0, 60),
  };
}
