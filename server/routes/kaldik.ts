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

import { KALDIK_CATEGORIES, MAX_TEXT_CHARS, MAX_UPLOAD_BYTES, ParsedKaldikPayload, firebaseApp } from '../config.ts';
import { detectDocumentFormat, extractReadableTextByKind } from '../lib/document.ts';
import { hasPdfSignature, mapPdfErrorToHttp, parseJsonFromModel, sanitizeParsedResult, uploadAndWaitForGeminiPdf } from '../lib/parsing.ts';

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

    const body = req.body as {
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

    if (!fileName || (!dataBase64 && !extractedTextFallback && extractedPageImages.length === 0)) {
      res.status(400).json({ error: 'File dokumen tidak lengkap. Pilih file Kaldik terlebih dahulu.' });
      return;
    }

    const fileBuffer = dataBase64 ? Buffer.from(dataBase64, 'base64') : Buffer.alloc(0);
    if (fileBuffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({
        error: 'Ukuran file Kaldik maksimal 18 MB.',
      });
      return;
    }

    const detected = detectDocumentFormat(fileName, mimeType, fileBuffer);
    if (detected.kind === 'unsupported') {
      res.status(400).json({
        error:
          'Format file belum didukung. Gunakan PDF, gambar/foto (PNG/JPG/WEBP), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), HTML, CSV, atau TXT.',
      });
      return;
    }

    if (detected.kind === 'pdf' && fileBuffer.length > 0 && !hasPdfSignature(fileBuffer)) {
      res.status(400).json({ error: 'File PDF yang dipilih tidak valid atau rusak.' });
      return;
    }

    const promptInstruction = `Anda adalah asisten administrasi pendidikan Indonesia yang sangat teliti dan cermat dalam membaca dokumen Kalender Pendidikan (Kaldik) resmi sekolah / dinas pendidikan (format grid kalender 12 bulan, tabel, presentasi slide, gambar/scan, maupun daftar teks).

Tugas Anda:
Ekstrak SELURUH tanggal penting, agenda sekolah, hari libur, ujian/asesmen, pembagian rapor, libur semester, dan penanda hari efektif dari dokumen yang diunggah tanpa melewatkan satu bulan pun.
Tahun ajaran acuan saat ini: "${academicYearHint}" (gunakan tahun ajaran yang tertulis pada dokumen apabila disebutkan secara eksplisit).

Aturan ekstraksi wajib:
1. Format tanggal HARUS YYYY-MM-DD (contoh: 2026-07-13). Periksa bulan dan tahun setiap kolom/tabel agar tidak tertukar antara Semester Ganjil (Jul–Des) dan Genap (Jan–Jun).
2. Jika suatu kegiatan berlangsung beberapa hari (rentang tanggal, misal 14-16 Juli atau 21 Des s.d. 2 Jan), isi startDate dan endDate sesuai awal dan akhir rentang. Jika hanya 1 hari, startDate dan endDate sama.
3. Jika dokumen berbentuk grid kotak kalender bulanan (angka tanggal yang diberi warna/simbol/kode seperti MPLS, PTS/STS, PAS/SAS, LHB/Rapor, Libur, dsb.), baca keterangan legenda/catatan kaki dengan cermat dan hubungkan warna/kode tersebut dengan tanggal tepatnya pada bulan dan tahun terkait!
4. Pilih category secara akurat dari tepat 6 nilai berikut:
   - "Hari Efektif" (awal masuk sekolah, hari efektif belajar, akhir semester)
   - "Hari Libur" (libur nasional, cuti bersama, libur keagamaan seperti Idul Fitri / Idul Adha / Maulid / Awal Ramadhan)
   - "Ujian / Asesmen" (STS/PTS, SAS/PAS/PAT, ANBK, TKA, Asesmen Sumatif/Akhir Jenjang)
   - "Kegiatan Sekolah" (MPLS, pesantren kilat/pondok Ramadhan, classmeeting, upacara/peringatan hari besar, proyek P5/kokurikuler)
   - "Pembagian Rapor" (penerimaan/pembagian rapor/LHB semester ganjil/genap)
   - "Libur Semester" (libur jeda semester ganjil / genap / libur akhir tahun pelajaran)
5. Pilih semester: "Ganjil" (Juli-Desember) atau "Genap" (Januari-Juni).
6. Tulis title singkat, jelas, dan informatif dalam Bahasa Indonesia. Tambahkan rincian penting (seperti nama kelas/kode legenda) ke kolom notes jika ada.
7. Jangan mengarang tanggal yang tidak terdapat atau tidak tersirat jelas dalam dokumen.`;

    const kaldikSchema = {
      type: Type.OBJECT,
      properties: {
        academicYear: {
          type: Type.STRING,
          description: 'Tahun ajaran kalender pendidikan, misalnya 2026/2027',
        },
        sourceTitle: {
          type: Type.STRING,
          description: 'Judul dokumen atau dinas/sekolah penerbit kalender pendidikan',
        },
        summary: {
          type: Type.STRING,
          description: 'Ringkasan singkat isi kalender pendidikan yang terbaca',
        },
        events: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              startDate: { type: Type.STRING, description: 'Format YYYY-MM-DD' },
              endDate: { type: Type.STRING, description: 'Format YYYY-MM-DD' },
              category: {
                type: Type.STRING,
                enum: [...KALDIK_CATEGORIES],
              },
              semester: {
                type: Type.STRING,
                enum: ['Ganjil', 'Genap'],
              },
              notes: { type: Type.STRING },
            },
            required: ['title', 'startDate', 'endDate', 'category', 'semester'],
          },
        },
      },
      required: ['academicYear', 'sourceTitle', 'events'],
    };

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
