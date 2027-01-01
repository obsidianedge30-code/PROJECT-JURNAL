import { MAX_TEXT_CHARS, MAX_UPLOAD_BYTES } from '../config.ts';
import { detectDocumentFormat } from './document.ts';
import { hasPdfSignature } from './parsing.ts';

export function parseKaldikPayload(rawBody: unknown) {
  const body = rawBody as {
    fileName?: unknown;
    mimeType?: unknown;
    dataBase64?: unknown;
    academicYearHint?: unknown;
    extractedTextFallback?: unknown;
    extractedPageImages?: unknown;
  };

  const fileName = typeof body.fileName === 'string' ? body.fileName.trim().slice(0, 180) : '';
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
  const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
  const academicYearHint =
    typeof body.academicYearHint === 'string' ? body.academicYearHint.trim().slice(0, 20) : '2026/2027';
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
        .slice(0, 14)
    : [];

  const missingInput = !fileName || (!dataBase64 && !extractedTextFallback && extractedPageImages.length === 0);

  const fileBuffer = dataBase64 ? Buffer.from(dataBase64, 'base64') : Buffer.alloc(0);
  const fileTooLarge = fileBuffer.length > MAX_UPLOAD_BYTES;

  const detected = detectDocumentFormat(fileName, mimeType, fileBuffer);
  const unsupportedFormat = detected.kind === 'unsupported';

  const invalidPdf = detected.kind === 'pdf' && fileBuffer.length > 0 && !hasPdfSignature(fileBuffer);

  return {
    missingInput,
    fileTooLarge,
    unsupportedFormat,
    invalidPdf,
    fileName,
    mimeType,
    dataBase64,
    academicYearHint,
    extractedTextFallback,
    extractedPageImages,
    fileBuffer,
    detected,
  };
}
