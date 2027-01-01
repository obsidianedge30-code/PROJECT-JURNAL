import fs from 'node:fs';

import path from 'node:path';


import express, { type Request, type Response } from 'express';






import { MAX_TEXTBOOK_BYTES } from '../config.ts';
import { detectDocumentFormat } from '../lib/document.ts';
import { hasPdfSignature, mapPdfErrorToHttp } from '../lib/parsing.ts';
import { decodeHeaderStr, resolveSafeTextbookPath, verifyBearerUid } from '../lib/contentCore.ts';
import { analyzeStoredTextbookDocument, writeTextbookMeta } from '../lib/textbookStorage.ts';

export function registerTextbookRoutes(app: express.Express): void {
  // Chunked upload untuk semua jenis file (hingga 45 MB) agar aman dari batas payload proxy
  app.post(
    '/api/textbooks/upload-chunk',
    express.raw({ type: () => true, limit: '8mb' }),
    async (req: Request, res: Response) => {
      const uid = await verifyBearerUid(req, res);
      if (!uid) return;

      const bookId = decodeHeaderStr(req.headers['x-book-id'], '', 120);
      const originalFileName = decodeHeaderStr(req.headers['x-file-name'], 'dokumen.pdf', 180);
      const rawMimeType = decodeHeaderStr(req.headers['x-mime-type'], '', 120);
      const chunkIndex = Number(req.headers['x-chunk-index']);
      const totalChunks = Number(req.headers['x-total-chunks']);

      if (
        !Number.isInteger(chunkIndex) ||
        !Number.isInteger(totalChunks) ||
        chunkIndex < 0 ||
        totalChunks < 1 ||
        totalChunks > 40 ||
        chunkIndex >= totalChunks
      ) {
        res.status(400).json({ error: 'Parameter potongan unggahan tidak valid.' });
        return;
      }

      const partPath = resolveSafeTextbookPath(uid, bookId, '.part');
      const finalBinPath = resolveSafeTextbookPath(uid, bookId, '.bin');
      if (!partPath || !finalBinPath) {
        res.status(400).json({ error: 'ID buku tidak valid.' });
        return;
      }

      const chunkBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (chunkBuf.length === 0) {
        res.status(400).json({ error: 'Potongan file kosong.' });
        return;
      }

      try {
        fs.mkdirSync(path.dirname(partPath), { recursive: true });
        if (chunkIndex === 0) {
          fs.writeFileSync(partPath, chunkBuf);
        } else {
          if (!fs.existsSync(partPath)) {
            res.status(400).json({ error: 'Urutan unggahan tidak ditemukan. Silakan ulangi unggah.' });
            return;
          }
          const currentSize = fs.statSync(partPath).size;
          if (currentSize + chunkBuf.length > MAX_TEXTBOOK_BYTES) {
            fs.unlinkSync(partPath);
            res.status(400).json({ error: 'Ukuran file buku ajar melebihi batas 45 MB.' });
            return;
          }
          fs.appendFileSync(partPath, chunkBuf);
        }

        const totalBytes = fs.statSync(partPath).size;
        if (chunkIndex === totalChunks - 1) {
          const headFd = fs.openSync(partPath, 'r');
          const headBuf = Buffer.alloc(Math.min(1024, totalBytes));
          fs.readSync(headFd, headBuf, 0, headBuf.length, 0);
          fs.closeSync(headFd);

          const detected = detectDocumentFormat(originalFileName, rawMimeType, headBuf);
          if (detected.kind === 'unsupported') {
            fs.unlinkSync(partPath);
            res.status(400).json({
              error:
                'Format file belum didukung. Gunakan PDF, foto/gambar (PNG/JPG/WEBP), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), HTML, CSV, atau TXT.',
            });
            return;
          }

          if (path.extname(originalFileName).toLowerCase() === '.pdf' && !hasPdfSignature(headBuf)) {
            fs.unlinkSync(partPath);
            res.status(400).json({ error: 'File yang diunggah bukan dokumen PDF yang valid.' });
            return;
          }

          fs.renameSync(partPath, finalBinPath);
          writeTextbookMeta(uid, bookId, {
            fileName: originalFileName,
            mimeType: detected.normalizedMime,
            fileKind: detected.kind,
          });
        }

        res.json({ ok: true, chunkIndex, uploadedBytes: totalBytes });
      } catch (err) {
        console.error('[upload-chunk]', err);
        res.status(500).json({ error: 'Gagal menyimpan potongan file di server.' });
      }
    }
  );

  app.post(
    '/api/textbooks/upload',
    express.raw({ type: () => true, limit: '30mb' }),
    async (req: Request, res: Response) => {
      const uid = await verifyBearerUid(req, res);
      if (!uid) return;

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({ error: 'Layanan pembaca buku ajar belum dikonfigurasi pada server.' });
        return;
      }

      const bookId = decodeHeaderStr(req.headers['x-book-id'], '', 120);
      const fileName = decodeHeaderStr(req.headers['x-file-name'], 'buku-ajar.pdf', 180);
      const mimeType = decodeHeaderStr(req.headers['x-mime-type'], '', 120);
      const subjectHint = decodeHeaderStr(req.headers['x-subject'], "Pendidikan Al-Qur'an dan Budi Pekerti", 100);
      const gradeHint = decodeHeaderStr(req.headers['x-grade-level'], 'auto', 10);

      const filePath = resolveSafeTextbookPath(uid, bookId, '.bin');
      if (!filePath) {
        res.status(400).json({ error: 'ID buku tidak valid.' });
        return;
      }

      const fileBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (fileBuffer.length === 0 || fileBuffer.length > MAX_TEXTBOOK_BYTES) {
        res.status(400).json({ error: 'Ukuran file harus antara 1 byte hingga 45 MB.' });
        return;
      }

      const detected = detectDocumentFormat(fileName, mimeType, fileBuffer);
      if (detected.kind === 'unsupported') {
        res.status(400).json({ error: 'Format file belum didukung.' });
        return;
      }

      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, fileBuffer);

      try {
        const result = await analyzeStoredTextbookDocument({
          apiKey,
          uid,
          bookId,
          filePath,
          fileName,
          mimeType: detected.normalizedMime,
          fileSizeBytes: fileBuffer.length,
          subjectHint,
          gradeHint,
        });
        res.json(result);
      } catch (err) {
        const mapped = mapPdfErrorToHttp(
          err,
          'Terjadi kendala saat membaca dokumen buku ajar. Pastikan file tidak rusak atau terkunci sandi.'
        );
        res.status(mapped.status).json({ error: mapped.error });
      }
    }
  );

  app.post(
    '/api/textbooks/:bookId/reattach',
    express.raw({ type: () => true, limit: '30mb' }),
    async (req: Request, res: Response) => {
      const uid = await verifyBearerUid(req, res);
      if (!uid) return;
      const bookId = String(req.params.bookId || '');
      const fileName = decodeHeaderStr(req.headers['x-file-name'], `${bookId}.pdf`, 180);
      const mimeType = decodeHeaderStr(req.headers['x-mime-type'], '', 120);
      const filePath = resolveSafeTextbookPath(uid, bookId, '.bin');
      if (!filePath) {
        res.status(400).json({ error: 'ID buku tidak valid.' });
        return;
      }
      const fileBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const detected = detectDocumentFormat(fileName, mimeType, fileBuffer);
      if (
        fileBuffer.length === 0 ||
        fileBuffer.length > MAX_TEXTBOOK_BYTES ||
        detected.kind === 'unsupported'
      ) {
        res.status(400).json({ error: 'File harus berupa format yang didukung dan maksimal 45 MB.' });
        return;
      }
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, fileBuffer);
      writeTextbookMeta(uid, bookId, {
        fileName,
        mimeType: detected.normalizedMime,
        fileKind: detected.kind,
      });
      res.json({ ok: true, fileSizeBytes: fileBuffer.length });
    }
  );

}
