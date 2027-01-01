import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';


import express, { type Request, type Response } from 'express';

import { getAuth } from 'firebase-admin/auth';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';



import { ParsedKaldikPayload, firebaseApp } from '../config.ts';
import { extractReadableTextByKind } from '../lib/document.ts';
import { mapPdfErrorToHttp, parseJsonFromModel, sanitizeParsedResult, uploadAndWaitForGeminiPdf } from '../lib/parsing.ts';

import { parseKaldikPayload } from '../lib/kaldikPayload.ts';
import { buildKaldikPrompt, KALDIK_SCHEMA } from '../lib/kaldikPrompt.ts';

export function registerKaldikRoutes(app: express.Express): void {
  app.post('/api/kaldik/parse', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/);
    if (!tokenMatch) {
      res.status(401).json({ error: 'Sesi autentikasi tidak ditemukan. Silakan masuk ulang.' });
      return;
    }

    try {
      const decoded = await getAuth(firebaseApp).verifyIdToken(tokenMatch[1]);
      if (!decoded.email_verified) {
        res.status(403).json({ error: 'Email akun Google belum terverifikasi.' });
        return;
      }
    } catch {
      res.status(401).json({ error: 'Token sesi tidak valid atau kedaluwarsa. Silakan muat ulang halaman.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Layanan pembaca dokumen belum dikonfigurasi pada server.' });
      return;
    }

    const kaldikPayload = parseKaldikPayload(req.body);
    if (kaldikPayload.missingInput) {
      res.status(400).json({ error: 'File dokumen tidak lengkap. Pilih file Kaldik terlebih dahulu.' });
      return;
    }
    if (kaldikPayload.fileTooLarge) {
      res.status(400).json({ error: 'Ukuran file Kaldik maksimal 18 MB.' });
      return;
    }
    if (kaldikPayload.unsupportedFormat) {
      res.status(400).json({
        error:
          'Format file belum didukung. Gunakan PDF, gambar/foto (PNG/JPG/WEBP), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), HTML, CSV, atau TXT.',
      });
      return;
    }
    if (kaldikPayload.invalidPdf) {
      res.status(400).json({ error: 'File PDF yang dipilih tidak valid atau rusak.' });
      return;
    }
    const {
      fileName, academicYearHint, extractedTextFallback,
      extractedPageImages, fileBuffer, detected,
    } = kaldikPayload;
    const promptInstruction = buildKaldikPrompt(academicYearHint);
    const kaldikSchema = KALDIK_SCHEMA;

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    let tempPdfPath: string | undefined;
    let remoteFileName: string | undefined;

    try {
      type ModelPart =
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
        | { fileData: { fileUri: string; mimeType: string } };

      const contentsParts: ModelPart[] = [{ text: promptInstruction }];

      if (detected.kind === 'pdf') {
        if (fileBuffer.length > 2 * 1024 * 1024) {
          tempPdfPath = path.join(os.tmpdir(), `kaldik_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.pdf`);
          fs.writeFileSync(tempPdfPath, fileBuffer);
          const uploaded = await uploadAndWaitForGeminiPdf(ai, tempPdfPath, fileName);
          remoteFileName = uploaded.remoteName;
          contentsParts.push({
            fileData: { fileUri: uploaded.fileUri, mimeType: 'application/pdf' },
          });
        } else if (fileBuffer.length > 0) {
          contentsParts.push({
            inlineData: {
              mimeType: 'application/pdf',
              data: fileBuffer.toString('base64'),
            },
          });
        } else if (extractedTextFallback) {
          contentsParts.push({
            text: `Teks isi dokumen PDF (${fileName}):\n\n${extractedTextFallback}`,
          });
        }
      } else if (detected.kind === 'image') {
        contentsParts.push({
          inlineData: {
            mimeType: detected.normalizedMime,
            data: fileBuffer.toString('base64'),
          },
        });
      } else {
        const extractedText = await extractReadableTextByKind(fileBuffer, detected.kind, detected.ext);
        if (!extractedText.trim()) {
          res.status(400).json({ error: `Dokumen (${fileName}) kosong atau tidak memiliki teks yang terbaca.` });
          return;
        }
        contentsParts.push({
          text: `Isi dokumen Kaldik (${fileName}):\n\n${extractedText}`,
        });
      }

      const runKaldikModel = async (
        parts: ModelPart[],
        level: ThinkingLevel
      ): Promise<ParsedKaldikPayload | null> => {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: parts,
          config: {
            thinkingConfig: { thinkingLevel: level },
            responseMimeType: 'application/json',
            responseSchema: kaldikSchema,
          },
        });
        const rawText = response.text || '';
        if (!rawText.trim()) return null;
        const parsedJson = parseJsonFromModel<Partial<ParsedKaldikPayload>>(rawText);
        return sanitizeParsedResult(parsedJson, academicYearHint);
      };

      let sanitized: ParsedKaldikPayload | null = null;
      try {
        sanitized = await runKaldikModel(contentsParts, ThinkingLevel.MEDIUM);
      } catch (primaryErr) {
        if (!extractedTextFallback && extractedPageImages.length === 0) {
          throw primaryErr;
        }
        console.warn('[Kaldik] Mencoba fallback setelah error primer:', primaryErr);
      }

      // Fallback tahap 2: gunakan teks PDF.js dan/atau gambar halaman scan PDF
      if (
        (!sanitized || sanitized.events.length === 0) &&
        (extractedTextFallback || extractedPageImages.length > 0)
      ) {
        const fallbackParts: ModelPart[] = [{ text: promptInstruction }];
        if (extractedTextFallback) {
          fallbackParts.push({
            text: `Teks hasil pembacaan file (${fileName}):\n\n${extractedTextFallback}`,
          });
        }
        extractedPageImages.forEach((img) => {
          fallbackParts.push({
            text: `Halaman ${img.pageNum || ''} dari dokumen "${fileName}":`,
          });
          fallbackParts.push({
            inlineData: {
              mimeType: 'image/jpeg',
              data: img.base64Jpeg,
            },
          });
        });
        sanitized = await runKaldikModel(fallbackParts, ThinkingLevel.LOW);
      }

      if (!sanitized || sanitized.events.length === 0) {
        res.status(422).json({
          error:
            'Tidak ditemukan tanggal kegiatan kalender pendidikan yang valid pada file ini. Pastikan file berisi kalender atau daftar tanggal yang jelas.',
        });
        return;
      }

      res.json(sanitized);
    } catch (err) {
      const mapped = mapPdfErrorToHttp(
        err,
        'Terjadi kendala saat membaca dokumen Kaldik. Pastikan file tidak rusak atau terenkripsi sandi.'
      );
      res.status(mapped.status).json({ error: mapped.error });
    } finally {
      if (tempPdfPath && fs.existsSync(tempPdfPath)) {
        fs.unlinkSync(tempPdfPath);
      }
      if (remoteFileName) {
        await ai.files.delete({ name: remoteFileName }).catch(() => undefined);
      }
    }
  });
}
