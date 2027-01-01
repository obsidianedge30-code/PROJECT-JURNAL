







import { GoogleGenAI } from '@google/genai';



import { AnalyzedTextbookResponse, buildDeterministicLkpdFallback, generateLkpdsBatchWithAi } from './lkpdEngine.ts';
import { buildDeterministicModulAjarFallback, generateModulAjarsBatchWithAi } from './modulAjarEngine.ts';

export async function enrichTextbookWithLkpdsAndModuls(
  ai: GoogleGenAI,
  analyzed: AnalyzedTextbookResponse,
  extraContext = ''
): Promise<AnalyzedTextbookResponse> {
  const CHUNK_SIZE = 4;
  const enrichedChapters = [...analyzed.chapters];

  for (let i = 0; i < enrichedChapters.length; i += CHUNK_SIZE) {
    const slice = enrichedChapters.slice(i, i + CHUNK_SIZE);
    const [lkpdRes, modulRes] = await Promise.allSettled([
      generateLkpdsBatchWithAi(ai, {
        bookTitle: analyzed.bookTitle,
        subject: analyzed.detectedSubject,
        gradeLevel: analyzed.detectedGradeLevel,
        chapters: slice,
        extraContext,
      }),
      generateModulAjarsBatchWithAi(ai, {
        bookTitle: analyzed.bookTitle,
        subject: analyzed.detectedSubject,
        gradeLevel: analyzed.detectedGradeLevel,
        chapters: slice,
        extraContext,
      }),
    ]);

    const generatedLkpds =
      lkpdRes.status === 'fulfilled'
        ? lkpdRes.value
        : slice.map((ch) =>
            buildDeterministicLkpdFallback(ch, analyzed.detectedSubject, analyzed.detectedGradeLevel)
          );
    const generatedModuls =
      modulRes.status === 'fulfilled'
        ? modulRes.value
        : slice.map((ch) =>
            buildDeterministicModulAjarFallback(
              ch,
              analyzed.detectedSubject,
              analyzed.detectedGradeLevel,
              analyzed.bookTitle
            )
          );

    slice.forEach((ch, idx) => {
      enrichedChapters[i + idx] = {
        ...ch,
        lkpd:
          generatedLkpds[idx] ||
          buildDeterministicLkpdFallback(ch, analyzed.detectedSubject, analyzed.detectedGradeLevel),
        modulAjar:
          generatedModuls[idx] ||
          buildDeterministicModulAjarFallback(
            ch,
            analyzed.detectedSubject,
            analyzed.detectedGradeLevel,
            analyzed.bookTitle
          ),
      };
    });
  }

  return {
    ...analyzed,
    chapters: enrichedChapters,
  };
}

