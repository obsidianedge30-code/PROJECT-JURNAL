import fs from 'node:fs';






import { GoogleGenAI, ThinkingLevel } from '@google/genai';



import { uploadAndWaitForGeminiPdf } from './parsing.ts';
import { AnalyzedTextbookResponse } from './lkpdEngine.ts';
import { enrichTextbookWithLkpdsAndModuls } from './enrichment.ts';
import { sanitizeAnalyzedBookResult } from './textbookSanitize.ts';
import { TEXTBOOK_RESPONSE_SCHEMA } from './textbookSchema.ts';

export { readTextbookMeta, resolveExistingTextbookFile, writeTextbookMeta, type StoredTextbookMeta } from './textbookMeta.ts';


import { prepareTextbookAnalysisInput } from './textbookAnalysisPrep.ts';

export async function analyzeStoredTextbookDocument(params: {
  apiKey: string;
  uid: string;
  bookId: string;
  filePath: string;
  fileName: string;
  mimeType?: string;
  fileSizeBytes: number;
  subjectHint: string;
  gradeHint: string;
  numPages?: number;
  outlineTitles?: string[];
  extractedTextFallback?: string;
  pageImages?: Array<{ pageNum?: number; base64Jpeg: string }>;
}): Promise<AnalyzedTextbookResponse> {
  const {
    apiKey,
    uid,
    bookId,
    filePath,
    fileName,
    mimeType = '',
    fileSizeBytes,
    subjectHint,
    gradeHint,
    numPages,
    outlineTitles = [],
    extractedTextFallback = '',
    pageImages = [],
  } = params;

  const { detected, extractedOfficeOrText, basePromptText, conciseRescuePrompt, isAlQuranOnly } =
    await prepareTextbookAnalysisInput({
      uid, bookId, filePath, fileName, mimeType, fileSizeBytes,
      subjectHint, gradeHint, numPages, outlineTitles, extractedTextFallback,
    });


  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  type BookPart =
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
    | { fileData: { fileUri: string; mimeType: string } };

  const runBookModel = async (
    parts: BookPart[],
    level: ThinkingLevel
  ): Promise<AnalyzedTextbookResponse | null> => {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: parts,
      config: {
        thinkingConfig: { thinkingLevel: level },
        responseMimeType: 'application/json',
        responseSchema: TEXTBOOK_RESPONSE_SCHEMA,
      },
    });
    return sanitizeAnalyzedBookResult(response.text || '', { fileName, fileSizeBytes, gradeHint, isAlQuranOnly, subjectHint });
  };

  let uploadedRemoteName: string | undefined;
  let uploadedFileUri: string | undefined;
  let primaryErr: unknown = null;

  let analyzedResult: AnalyzedTextbookResponse | null = null;

  try {
    // Tahap 1: Pembacaan Cermat Primer (ThinkingLevel.MEDIUM)
    if (detected.kind === 'pdf') {
      try {
        const uploaded = await uploadAndWaitForGeminiPdf(ai, filePath, fileName);
        uploadedRemoteName = uploaded.remoteName;
        uploadedFileUri = uploaded.fileUri;

        const primaryParts: BookPart[] = [
          { text: basePromptText },
          { fileData: { fileUri: uploaded.fileUri, mimeType: 'application/pdf' } },
        ];
        if (extractedTextFallback) {
          primaryParts.push({
            text: `Teks tambahan / Daftar Isi terdeteksi untuk referensi silang:\n${extractedTextFallback.slice(0, 40000)}`,
          });
        }

        const res1 = await runBookModel(primaryParts, ThinkingLevel.MEDIUM);
        if (res1 && res1.chapters.length > 0) {
          analyzedResult = res1;
        }
      } catch (err) {
        primaryErr = err;
        console.warn('[Textbook PDF] Tahap 1 gagal, lanjut ke tahap 2:', err);
      }
    } else if (detected.kind === 'image') {
      const imgBuf = fs.readFileSync(filePath);
      const imgParts: BookPart[] = [
        { text: basePromptText },
        {
          inlineData: {
            mimeType: detected.normalizedMime,
            data: imgBuf.toString('base64'),
          },
        },
      ];
      try {
        const res1 = await runBookModel(imgParts, ThinkingLevel.MEDIUM);
        if (res1 && res1.chapters.length > 0) analyzedResult = res1;
      } catch (err) {
        primaryErr = err;
      }
      if (!analyzedResult) {
        const res2 = await runBookModel(
          [
            { text: conciseRescuePrompt },
            imgParts[1],
          ],
          ThinkingLevel.LOW
        );
        if (res2 && res2.chapters.length > 0) analyzedResult = res2;
      }
    } else {
      // Word, Excel, PowerPoint, Text, CSV, Markdown, HTML
      const docTextSlice = extractedOfficeOrText.slice(0, 150000);
      try {
        const res1 = await runBookModel(
          [
            { text: basePromptText },
            { text: `Isi lengkap dokumen "${fileName}":\n\n${docTextSlice}` },
          ],
          ThinkingLevel.MEDIUM
        );
        if (res1 && res1.chapters.length > 0) analyzedResult = res1;
      } catch (err) {
        primaryErr = err;
      }
      if (!analyzedResult) {
        const res2 = await runBookModel(
          [
            { text: conciseRescuePrompt },
            { text: `Isi dokumen "${fileName}":\n\n${docTextSlice.slice(0, 120000)}` },
          ],
          ThinkingLevel.LOW
        );
        if (res2 && res2.chapters.length > 0) analyzedResult = res2;
      }
    }

    // Tahap 2 khusus PDF: Fallback teks PDF.js + gambar halaman hasil render (untuk PDF scan / terproteksi / besar)
    if (!analyzedResult && detected.kind === 'pdf' && (extractedTextFallback || pageImages.length > 0)) {
      const fallbackParts: BookPart[] = [{ text: basePromptText }];
      if (extractedTextFallback) {
        fallbackParts.push({
          text: `Berikut adalah daftar isi dan teks lengkap halaman buku yang diekstrak dari PDF "${fileName}":\n\n${extractedTextFallback.slice(0, 145000)}`,
        });
      }
      pageImages.slice(0, 16).forEach((img) => {
        fallbackParts.push({
          text: `Gambar pindaian Halaman ${img.pageNum || ''} buku "${fileName}":`,
        });
        fallbackParts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: img.base64Jpeg,
          },
        });
      });

      try {
        const res2 = await runBookModel(fallbackParts, ThinkingLevel.LOW);
        if (res2 && res2.chapters.length > 0) analyzedResult = res2;
      } catch (err2) {
        primaryErr = primaryErr || err2;
        console.warn('[Textbook PDF] Tahap 2 gagal, mencoba tahap penyelamatan ringkas:', err2);
      }

      // Tahap 3 (Rescue ringkas) apabila JSON terpotong karena buku sangat tebal
      if (!analyzedResult) {
        const rescueParts: BookPart[] = [
          { text: conciseRescuePrompt },
          ...fallbackParts.slice(1),
        ];
        const res3 = await runBookModel(rescueParts, ThinkingLevel.LOW);
        if (res3 && res3.chapters.length > 0) analyzedResult = res3;
      }
    } else if (!analyzedResult && detected.kind === 'pdf' && uploadedFileUri) {
      // Tahap 3 dengan fileUri yang sama tapi prompt ringkas & ThinkingLevel.LOW
      const res3 = await runBookModel(
        [
          { text: conciseRescuePrompt },
          { fileData: { fileUri: uploadedFileUri, mimeType: 'application/pdf' } },
        ],
        ThinkingLevel.LOW
      );
      if (res3 && res3.chapters.length > 0) analyzedResult = res3;
    }

    if (!analyzedResult || analyzedResult.chapters.length === 0) {
      if (primaryErr) throw primaryErr;
      throw new Error(
        'Tidak ditemukan daftar bab atau materi yang dapat diekstrak dari dokumen ini. Pastikan file berisi daftar materi, bab, atau foto halaman yang jelas terbaca.'
      );
    }

    return await enrichTextbookWithLkpdsAndModuls(
      ai,
      analyzedResult,
      extractedTextFallback || extractedOfficeOrText
    );
  } finally {
    if (uploadedRemoteName) {
      await ai.files.delete({ name: uploadedRemoteName }).catch(() => undefined);
    }
  }
}
