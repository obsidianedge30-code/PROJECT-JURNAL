import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import heicConvert from 'heic-convert';
import mammoth from 'mammoth';

import { MAX_TEXTBOOK_BYTES } from '../config.ts';
import { detectDocumentFormat, extractReadableTextByKind } from '../lib/document.ts';
import { hasPdfSignature, mapPdfErrorToHttp } from '../lib/parsing.ts';
import { decodeHeaderStr, resolveSafeTextbookPath, verifyBearerUid } from '../lib/contentCore.ts';
import { analyzeStoredTextbookDocument, readTextbookMeta, resolveExistingTextbookFile, writeTextbookMeta } from '../lib/textbookStorage.ts';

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
