import { detectDocumentFormat, extractReadableTextByKind } from './document.ts';
import { normalizeExamImageForGemini } from './examGraderCore.ts';

export type AnswerKeyPromptPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

export interface BuildAnswerKeyPromptPartsArgs {
  body: { subject?: unknown; examTitle?: unknown };
  fileName: string;
  rawMime: string;
  fileBuffer: Buffer;
  cleanB64: string;
  extractedTextFallback: string;
  extractedPageImages: Array<{ pageNum?: number; base64Jpeg: string }>;
}

export async function buildAnswerKeyPromptParts(
  args: BuildAnswerKeyPromptPartsArgs
): Promise<AnswerKeyPromptPart[] | null> {
  const { body, fileName, rawMime, fileBuffer, cleanB64, extractedTextFallback, extractedPageImages } = args;

  const detected = detectDocumentFormat(fileName, rawMime, fileBuffer);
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

  const subject =
    typeof body.subject === 'string' && body.subject.trim()
      ? body.subject.trim().slice(0, 100)
      : "Pendidikan Al-Qur'an dan Budi Pekerti";
  const examTitleHint =
    typeof body.examTitle === 'string' ? body.examTitle.trim().slice(0, 140) : '';

  const promptParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  if (detected.kind === 'image' && cleanB64) {
    const normalizedImg = await normalizeExamImageForGemini(fileBuffer, detected.normalizedMime, cleanB64);
    promptParts.push({
      inlineData: {
        mimeType: normalizedImg.mimeType,
        data: normalizedImg.data,
      },
    });
  } else if (detected.kind === 'pdf') {
    if (extractedPageImages.length > 0) {
      extractedPageImages.forEach((img) => {
        promptParts.push({
          inlineData: { mimeType: 'image/jpeg', data: img.base64Jpeg },
        });
      });
    } else if (cleanB64 && fileBuffer.length <= 12 * 1024 * 1024) {
      promptParts.push({
        inlineData: { mimeType: 'application/pdf', data: cleanB64 },
      });
    }
  }

  const instruction = [
    `Ekstrak seluruh KUNCI JAWABAN resmi dari dokumen/foto guru berikut untuk mata pelajaran "${subject}".`,
    examTitleHint ? `Konteks judul ulangan: "${examTitleHint}".` : '',
    'Aturan ekstraksi super teliti:',
    '1. Baca semua nomor soal secara berurutan (1, 2, 3, dst.), termasuk jika disajikan dalam beberapa kolom atau tabel.',
    '2. Jika soal berbentuk Pilihan Ganda (PG), tulis huruf pilihan yang benar dengan rapi (mis. "A", "B", "C", "D", atau "E"). Jika kunci juga mencantumkan teks pilihan, utamakan huruf kapital opsi yang benar pada field answer jika jelas berupa PG, atau tulis jawaban singkat/poin inti untuk isian/uraian.',
    '3. Tentukan questionType persis salah satu dari: "pg", "isian", atau "uraian".',
    '4. Isi detectedTitle dengan judul ulangan/dokumen jika tampak pada header, atau kosongkan "" jika tidak ada.',
    '5. Jangan melewatkan nomor apa pun yang terlihat pada kunci jawaban.',
    officeOrTextContent ? `\nTEKS DOKUMEN KUNCI JAWABAN:\n${officeOrTextContent.slice(0, 45000)}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  promptParts.push({ text: instruction });

  if (
    promptParts.length === 1 &&
    !officeOrTextContent &&
    detected.kind !== 'image' &&
    detected.kind !== 'pdf'
  ) {
    return null;
  }
  return promptParts;
}
