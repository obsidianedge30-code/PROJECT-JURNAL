import fs from 'node:fs';



import express, { type Request, type Response } from 'express';






import { detectDocumentFormat, extractReadableTextByKind } from '../lib/document.ts';
import { mapPdfErrorToHttp } from '../lib/parsing.ts';
import { resolveSafeTextbookPath, verifyBearerUid } from '../lib/contentCore.ts';
import { analyzeStoredTextbookDocument, readTextbookMeta, resolveExistingTextbookFile } from '../lib/textbookStorage.ts';

export function registerTextbookAnalysisRoutes(app: express.Express): void {
  app.post('/api/textbooks/analyze', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Layanan pembaca buku ajar belum dikonfigurasi pada server.' });
      return;
    }

    const body = req.body as {
      bookId?: unknown;
      fileName?: unknown;
      mimeType?: unknown;
      subject?: unknown;
      gradeLevel?: unknown;
      numPages?: unknown;
      outlineTitles?: unknown;
      extractedTextFallback?: unknown;
      pageImages?: unknown;
    };

    const bookId = typeof body.bookId === 'string' ? body.bookId.trim().slice(0, 120) : '';
    const fileName =
      typeof body.fileName === 'string' && body.fileName.trim()
        ? body.fileName.trim().slice(0, 180)
        : 'buku-ajar.pdf';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const subjectHint =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 100)
        : "Pendidikan Al-Qur'an dan Budi Pekerti";
    const gradeHint =
      typeof body.gradeLevel === 'string' ? body.gradeLevel.trim().slice(0, 10) : 'auto';
    const numPages =
      typeof body.numPages === 'number' && Number.isFinite(body.numPages) ? body.numPages : undefined;
    const outlineTitles = Array.isArray(body.outlineTitles)
      ? body.outlineTitles.filter((x): x is string => typeof x === 'string').slice(0, 120)
      : [];
    const extractedTextFallback =
      typeof body.extractedTextFallback === 'string'
        ? body.extractedTextFallback.trim().slice(0, 150000)
        : '';
    const pageImages = Array.isArray(body.pageImages)
      ? body.pageImages
          .filter(
            (img): img is { pageNum?: number; base64Jpeg: string } =>
              Boolean(
                img &&
                  typeof img === 'object' &&
                  typeof (img as { base64Jpeg?: unknown }).base64Jpeg === 'string' &&
                  (img as { base64Jpeg: string }).base64Jpeg.length > 0
              )
          )
          .slice(0, 16)
      : [];

    const existing = resolveExistingTextbookFile(uid, bookId);
    if (!existing) {
      res.status(404).json({ error: 'File dokumen tidak ditemukan di server. Silakan unggah ulang.' });
      return;
    }

    const fileSizeBytes = fs.statSync(existing.filePath).size;

    try {
      const result = await analyzeStoredTextbookDocument({
        apiKey,
        uid,
        bookId,
        filePath: existing.filePath,
        fileName,
        mimeType,
        fileSizeBytes,
        subjectHint,
        gradeHint,
        numPages,
        outlineTitles,
        extractedTextFallback,
        pageImages,
      });
      res.json(result);
    } catch (err) {
      const mapped = mapPdfErrorToHttp(
        err,
        'Terjadi kendala saat membaca file dokumen. Pastikan file utuh dan tidak terkunci kata sandi.'
      );
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  app.get('/api/textbooks/:bookId/file', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;
    const bookId = String(req.params.bookId || '');
    const existing = resolveExistingTextbookFile(uid, bookId);
    if (!existing) {
      if (!resolveSafeTextbookPath(uid, bookId, '.bin')) {
        res.status(400).json({ error: 'ID buku tidak valid.' });
        return;
      }
      res.status(404).json({
        error: 'File buku belum tersimpan di server saat ini. Anda dapat melampirkan ulang file atau membukanya dari salinan perangkat ini.',
      });
      return;
    }

    const meta = readTextbookMeta(uid, bookId);
    const mimeType = meta?.mimeType || 'application/pdf';
    const downloadName = (meta?.fileName || `${bookId}.pdf`).replace(/["\r\n]/g, '_');

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${downloadName}"`);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    fs.createReadStream(existing.filePath).pipe(res);
  });

  app.get('/api/textbooks/:bookId/text', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;
    const bookId = String(req.params.bookId || '');
    if (!resolveSafeTextbookPath(uid, bookId, '.bin')) {
      res.status(400).json({ error: 'ID buku tidak valid.' });
      return;
    }

    const meta = readTextbookMeta(uid, bookId);
    if (meta?.extractedText) {
      res.json({
        fileName: meta.fileName,
        mimeType: meta.mimeType,
        fileKind: meta.fileKind,
        text: meta.extractedText,
      });
      return;
    }

    const existing = resolveExistingTextbookFile(uid, bookId);
    if (!existing) {
      res.status(404).json({ error: 'Teks dokumen tidak ditemukan.' });
      return;
    }

    const fileName = meta?.fileName || `${bookId}.pdf`;
    const headBuf = fs.readFileSync(existing.filePath);
    const detected = detectDocumentFormat(fileName, meta?.mimeType || '', headBuf);
    try {
      const extracted = await extractReadableTextByKind(headBuf, detected.kind, detected.ext);
      res.json({
        fileName,
        mimeType: detected.normalizedMime,
        fileKind: detected.kind,
        text: extracted,
      });
    } catch {
      res.json({
        fileName,
        mimeType: detected.normalizedMime,
        fileKind: detected.kind,
        text: '',
      });
    }
  });

  app.delete('/api/textbooks/:bookId', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;
    const bookId = String(req.params.bookId || '');
    const binPath = resolveSafeTextbookPath(uid, bookId, '.bin');
    const pdfPath = resolveSafeTextbookPath(uid, bookId, '.pdf');
    const metaPath = resolveSafeTextbookPath(uid, bookId, '.meta.json');
    const partPath = resolveSafeTextbookPath(uid, bookId, '.part');
    if (!binPath) {
      res.status(400).json({ error: 'ID buku tidak valid.' });
      return;
    }
    [binPath, pdfPath, metaPath, partPath].forEach((p) => {
      if (p && fs.existsSync(p)) fs.unlinkSync(p);
    });
    res.json({ ok: true });
  });

}
