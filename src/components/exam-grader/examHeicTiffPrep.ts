import {
  decodeTiffFileToJpeg,
  fileToBase64,
  prepareExamImageFromBlob,
  type PreparedExamFilePayload,
} from './examImagePrep';

export async function prepareHeicExamFile(file: File): Promise<PreparedExamFilePayload | null> {
const lowerName = file.name.toLowerCase();
const lowerMime = (file.type || '').toLowerCase();
const isHeic =
  lowerMime.includes('heic') ||
  lowerMime.includes('heif') ||
  /\.(heic|heif)$/i.test(lowerName);
if (!isHeic) return null;
try {
  const nativeDecoded = await prepareExamImageFromBlob(file);
  return {
    kind: 'image',
    fileName: file.name,
    fileSizeBytes: file.size,
    previewDataUrl: nativeDecoded.dataUrl,
    mimeType: nativeDecoded.mimeType,
    dataBase64: nativeDecoded.base64,
    extractedTextFallback: '',
    extractedPageImages: [],
  };
} catch {
  try {
    const heic2any = (await import('heic2any')).default;
    const converted = await heic2any({
      blob: file,
      toType: 'image/jpeg',
      quality: 0.9,
    });
    const jpegBlob = Array.isArray(converted) ? converted[0] : converted;
    const prepared = await prepareExamImageFromBlob(jpegBlob);
    return {
      kind: 'image',
      fileName: file.name,
      fileSizeBytes: file.size,
      previewDataUrl: prepared.dataUrl,
      mimeType: prepared.mimeType,
      dataBase64: prepared.base64,
      extractedTextFallback: '',
      extractedPageImages: [],
    };
  } catch {
    // Fallback: kirim raw HEIC/HEIF ke server untuk dikonversi dengan heic-convert / Gemini native HEIC
    if (file.size > 14 * 1024 * 1024) {
      throw new Error('Ukuran file HEIC maksimal 14 MB.');
    }
    return {
      kind: 'image',
      fileName: file.name,
      fileSizeBytes: file.size,
      previewDataUrl: '',
        mimeType: lowerName.endsWith('.heif') ? 'image/heif' : 'image/heic',
      dataBase64: await fileToBase64(file),
      extractedTextFallback: '',
      extractedPageImages: [],
    };
  }
}
  return null;
}

export async function prepareTiffExamFile(file: File): Promise<PreparedExamFilePayload | null> {
const lowerName = file.name.toLowerCase();
const lowerMime = (file.type || '').toLowerCase();
const isTiff = lowerMime.includes('tiff') || /\.(tif|tiff)$/i.test(lowerName);
if (!isTiff) return null;
try {
  const nativeDecoded = await prepareExamImageFromBlob(file);
  return {
    kind: 'image',
    fileName: file.name,
    fileSizeBytes: file.size,
    previewDataUrl: nativeDecoded.dataUrl,
    mimeType: nativeDecoded.mimeType,
    dataBase64: nativeDecoded.base64,
    extractedTextFallback: '',
    extractedPageImages: [],
  };
} catch {
  const tiffDecoded = await decodeTiffFileToJpeg(file);
  return {
    kind: 'image',
    fileName: file.name,
    fileSizeBytes: file.size,
    previewDataUrl: tiffDecoded.dataUrl,
    mimeType: tiffDecoded.mimeType,
    dataBase64: tiffDecoded.base64,
    extractedTextFallback: '',
    extractedPageImages: [],
  };
}
  return null;
}
