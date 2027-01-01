import { MAX_TEXT_CHARS } from '../config.ts';
import { detectDocumentFormat, extractReadableTextByKind } from './document.ts';
import {
  extractMcqLetter,
  parseAnswerKeyItemsFromText,
  type ServerAnswerKeyItem,
} from './examGraderCore.ts';

export async function parseExamScanPayload(rawBody: unknown) {
const body = rawBody as {
  imageBase64?: unknown;
  dataBase64?: unknown;
  fileName?: unknown;
  mimeType?: unknown;
  extractedTextFallback?: unknown;
  extractedPageImages?: unknown;
  examTitle?: unknown;
  subject?: unknown;
  scoringMode?: unknown;
  pointsPerCorrect?: unknown;
  questionCountHint?: unknown;
  answerKey?: unknown;
  answerKeyItems?: unknown;
  kkm?: unknown;
};

const fileName = typeof body.fileName === 'string' ? body.fileName.trim().slice(0, 180) : '';
const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
const rawB64 =
  typeof body.dataBase64 === 'string' && body.dataBase64.trim()
    ? body.dataBase64.trim()
    : typeof body.imageBase64 === 'string'
      ? body.imageBase64.trim()
      : '';
const cleanB64 = rawB64.replace(/^data:[^;]+;base64,/, '');
const extractedTextFallback =
  typeof body.extractedTextFallback === 'string'
    ? body.extractedTextFallback.trim().slice(0, MAX_TEXT_CHARS)
    : '';
const extractedPageImages = Array.isArray(body.extractedPageImages)
  ? body.extractedPageImages
      .filter(
        (img): img is { pageNum?: number; base64Jpeg: string } =>
          Boolean(
            img &&
              typeof img === 'object' &&
              typeof (img as { base64Jpeg?: unknown }).base64Jpeg === 'string' &&
              (img as { base64Jpeg: string }).base64Jpeg.length > 0
          )
      )
      .slice(0, 8)
  : [];

const missingInput = !cleanB64 && !extractedTextFallback && extractedPageImages.length === 0;

const fileBuffer = cleanB64 ? Buffer.from(cleanB64, 'base64') : Buffer.alloc(0);
const fileTooLarge =
  fileBuffer.length > 15 * 1024 * 1024 && !extractedTextFallback && extractedPageImages.length === 0;

const detected = detectDocumentFormat(fileName || 'lembar_ulangan.jpg', rawMime, fileBuffer);
let officeOrTextContent = extractedTextFallback;

if (
  !officeOrTextContent &&
  fileBuffer.length > 0 &&
  (detected.kind === 'docx' ||
    detected.kind === 'xlsx' ||
    detected.kind === 'pptx' ||
    detected.kind === 'text')
) {
  try {
    officeOrTextContent = await extractReadableTextByKind(fileBuffer, detected.kind, detected.ext);
  } catch {
    officeOrTextContent = '';
  }
}

const examTitle =
  typeof body.examTitle === 'string' && body.examTitle.trim()
    ? body.examTitle.trim().slice(0, 140)
    : 'Ulangan Harian';
const subject =
  typeof body.subject === 'string' && body.subject.trim()
    ? body.subject.trim().slice(0, 100)
    : "Pendidikan Al-Qur'an dan Budi Pekerti";
const scoringMode = body.scoringMode === 'auto_100' ? 'auto_100' : 'per_question';
const rawPts = Number(body.pointsPerCorrect);
const pointsPerCorrect =
  Number.isFinite(rawPts) && rawPts > 0 ? Math.min(100, Math.max(0.1, rawPts)) : 10;
const rawHint = Number(body.questionCountHint);
const questionCountHint =
  Number.isFinite(rawHint) && rawHint > 0 ? Math.min(200, Math.round(rawHint)) : 0;
const answerKey = typeof body.answerKey === 'string' ? body.answerKey.trim().slice(0, 4000) : '';
const rawKkm = Number(body.kkm);
const kkm = Number.isFinite(rawKkm) ? Math.min(100, Math.max(0, rawKkm)) : 75;

// Susun Master Key terstruktur dari payload atau parsing teks kunci
const structuredKeyItems: ServerAnswerKeyItem[] = [];
if (Array.isArray(body.answerKeyItems) && body.answerKeyItems.length > 0) {
  const seenNums = new Set<number>();
  body.answerKeyItems.slice(0, 200).forEach((rawIt, idx) => {
    const obj = (rawIt || {}) as Record<string, unknown>;
    const num = Number(obj.number);
    const qNum = Number.isFinite(num) && num >= 1 && num <= 200 ? Math.round(num) : idx + 1;
    const ans = typeof obj.answer === 'string' ? obj.answer.trim().slice(0, 160) : '';
    if (ans && !seenNums.has(qNum)) {
      seenNums.add(qNum);
      const qType =
        obj.questionType === 'isian' || obj.questionType === 'uraian'
          ? obj.questionType
          : extractMcqLetter(ans)
            ? 'pg'
            : 'isian';
      structuredKeyItems.push({ number: qNum, answer: ans, questionType: qType });
    }
  });
  structuredKeyItems.sort((a, b) => a.number - b.number);
} else if (answerKey) {
  structuredKeyItems.push(...parseAnswerKeyItemsFromText(answerKey));
}

const effectiveCountHint = Math.max(
  questionCountHint,
  structuredKeyItems.length > 0 ? structuredKeyItems[structuredKeyItems.length - 1].number : 0
);

const formattedMasterKeyPrompt =
  structuredKeyItems.length > 0
    ? structuredKeyItems.map((k) => `${k.number}. ${k.answer}`).join('\n')
    : answerKey;

  return {
    missingInput,
    fileTooLarge,
    fileName,
    rawMime,
    cleanB64,
    extractedTextFallback,
    extractedPageImages,
    fileBuffer,
    detected,
    officeOrTextContent,
    examTitle,
    subject,
    scoringMode,
    pointsPerCorrect,
    questionCountHint,
    answerKey,
    kkm,
    structuredKeyItems,
    effectiveCountHint,
    formattedMasterKeyPrompt,
  };
}
