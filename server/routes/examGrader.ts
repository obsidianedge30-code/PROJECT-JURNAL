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

import { MAX_TEXT_CHARS } from '../config.ts';
import { detectDocumentFormat, extractReadableTextByKind } from '../lib/document.ts';
import { mapPdfErrorToHttp } from '../lib/parsing.ts';
import { verifyBearerUid } from '../lib/contentCore.ts';

export function registerExamGraderRoutes(app: express.Express): void {
  interface ServerAnswerKeyItem {
    number: number;
    answer: string;
    questionType: 'pg' | 'isian' | 'uraian';
  }

  const extractMcqLetter = (rawVal: string): string | null => {
    const trimmed = rawVal.trim();
    if (!trimmed) return null;
    const direct = trimmed.match(/^\(?([A-Ea-e])\)?[\s.):\-/]?$/);
    if (direct) return direct[1].toUpperCase();
    const prefixed = trimmed.match(/^(?:pilihan|opsi|jawaban)?\s*\(?([A-Ea-e])\)?(?:[.)\-:\s]|$)/i);
    if (prefixed) {
      const candidate = prefixed[1].toUpperCase();
      // Only treat as MCQ letter if the string isn't a long Indonesian word starting with A-E
      if (trimmed.length === 1 || /^[\s(]*[A-Ea-e][).:\-\s]/.test(trimmed)) {
        return candidate;
      }
    }
    return null;
  };

  const parseAnswerKeyItemsFromText = (rawText: string): ServerAnswerKeyItem[] => {
    const map = new Map<number, ServerAnswerKeyItem>();
    const normalized = rawText.replace(/\r\n/g, '\n').trim();
    if (!normalized) return [];

    // Coba pola per token ber-nomor (mis: "1.A 2.B 3.C" atau per baris "1. Jawaban")
    const lines = normalized.split(/\n+/);
    const multiPerLineRegex = /(?:^|[\s,;|])(\d{1,3})\s*[.):\-=]?\s*([A-Ea-e])(?=$|[\s,;|.])/g;

    for (const line of lines) {
      const cleanLine = line.trim();
      if (!cleanLine) continue;

      const matches = Array.from(cleanLine.matchAll(multiPerLineRegex));
      if (matches.length >= 2) {
        for (const m of matches) {
          const num = Number(m[1]);
          if (num >= 1 && num <= 200) {
            map.set(num, {
              number: num,
              answer: m[2].toUpperCase(),
              questionType: 'pg',
            });
          }
        }
        continue;
      }

      const singleLineMatch = cleanLine.match(/^(\d{1,3})\s*[.):\-=]\s*(.+)$/);
      if (singleLineMatch) {
        const num = Number(singleLineMatch[1]);
        const ans = singleLineMatch[2].trim().slice(0, 160);
        if (num >= 1 && num <= 200 && ans) {
          const letter = extractMcqLetter(ans);
          map.set(num, {
            number: num,
            answer: letter && ans.length <= 4 ? letter : ans,
            questionType: letter ? 'pg' : ans.length > 35 ? 'uraian' : 'isian',
          });
        }
        continue;
      }

      if (matches.length === 1) {
        const num = Number(matches[0][1]);
        if (num >= 1 && num <= 200) {
          map.set(num, {
            number: num,
            answer: matches[0][2].toUpperCase(),
            questionType: 'pg',
          });
        }
      }
    }

    return Array.from(map.values()).sort((a, b) => a.number - b.number);
  };

  const normalizeExamImageForGemini = async (
    fileBuffer: Buffer,
    normalizedMime: string,
    cleanB64: string
  ): Promise<{ mimeType: string; data: string }> => {
    if (normalizedMime === 'image/heic' || normalizedMime === 'image/heif') {
      try {
        const converted = await heicConvert({
          buffer: fileBuffer,
          format: 'JPEG',
          quality: 0.9,
        });
        return {
          mimeType: 'image/jpeg',
          data: Buffer.from(converted).toString('base64'),
        };
      } catch {
        // Fallback ke dukungan native HEIC/HEIF milik Gemini jika konverter mengalami varian tertentu
        return { mimeType: normalizedMime, data: cleanB64 };
      }
    }

    if (
      normalizedMime === 'image/jpeg' ||
      normalizedMime === 'image/png' ||
      normalizedMime === 'image/webp'
    ) {
      return { mimeType: normalizedMime, data: cleanB64 };
    }

    return { mimeType: normalizedMime, data: cleanB64 };
  };

  app.post('/api/exam-grader/parse-key', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Layanan pembaca kunci jawaban AI belum dikonfigurasi pada server.' });
      return;
    }

    const body = req.body as {
      fileName?: unknown;
      mimeType?: unknown;
      dataBase64?: unknown;
      extractedTextFallback?: unknown;
      extractedPageImages?: unknown;
      subject?: unknown;
      examTitle?: unknown;
    };

    const fileName = typeof body.fileName === 'string' ? body.fileName.trim().slice(0, 180) : 'kunci_jawaban';
    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const rawB64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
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

    if (!cleanB64 && !extractedTextFallback && extractedPageImages.length === 0) {
      res.status(400).json({ error: 'File kunci jawaban belum dipilih.' });
      return;
    }

    const fileBuffer = cleanB64 ? Buffer.from(cleanB64, 'base64') : Buffer.alloc(0);
    if (fileBuffer.length > 15 * 1024 * 1024 && !extractedTextFallback && extractedPageImages.length === 0) {
      res.status(400).json({ error: 'Ukuran file kunci jawaban maksimal 15 MB.' });
      return;
    }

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
      res.status(400).json({
        error: 'Format file kunci jawaban tidak terbaca. Gunakan foto (JPG/PNG/HEIC/WEBP/TIFF), PDF, Word (.docx), Excel (.xlsx), atau teks.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptParts,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedTitle: { type: Type.STRING },
              totalQuestions: { type: Type.INTEGER },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.INTEGER },
                    answer: { type: Type.STRING },
                    questionType: {
                      type: Type.STRING,
                      enum: ['pg', 'isian', 'uraian'],
                    },
                  },
                  required: ['number', 'answer', 'questionType'],
                },
              },
            },
            required: ['detectedTitle', 'totalQuestions', 'items'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}') as {
        detectedTitle?: unknown;
        totalQuestions?: unknown;
        items?: unknown;
      };

      const rawItems = Array.isArray(parsed.items) ? parsed.items.slice(0, 200) : [];
      const itemMap = new Map<number, ServerAnswerKeyItem>();

      rawItems.forEach((raw, idx) => {
        const obj = (raw || {}) as Record<string, unknown>;
        const num = Number(obj.number);
        const qNum = Number.isFinite(num) && num >= 1 && num <= 200 ? Math.round(num) : idx + 1;
        const rawAns = typeof obj.answer === 'string' ? obj.answer.trim().slice(0, 160) : '';
        const qType =
          obj.questionType === 'isian' || obj.questionType === 'uraian' ? obj.questionType : 'pg';
        const letter = qType === 'pg' ? extractMcqLetter(rawAns) : null;
        const cleanAnswer = letter || rawAns || '-';
        itemMap.set(qNum, {
          number: qNum,
          answer: cleanAnswer,
          questionType: qType,
        });
      });

      const items = Array.from(itemMap.values()).sort((a, b) => a.number - b.number);
      if (items.length === 0) {
        res.status(422).json({
          error: 'Kunci jawaban tidak terbaca dari file. Pastikan nomor soal dan jawabannya terlihat jelas.',
        });
        return;
      }

      const formattedKeyText = items
        .map((it) => `${it.number}. ${it.answer}`)
        .join('\n')
        .slice(0, 4000);

      res.json({
        result: {
          detectedTitle:
            typeof parsed.detectedTitle === 'string' ? parsed.detectedTitle.trim().slice(0, 140) : '',
          totalQuestions: Math.max(
            items.length,
            Math.min(200, Math.round(Number(parsed.totalQuestions) || items.length))
          ),
          items,
          formattedKeyText,
        },
      });
    } catch (err) {
      const mapped = mapPdfErrorToHttp(
        err,
        'Gagal membaca file kunci jawaban. Pastikan foto/dokumen jelas dan tidak terproteksi kata sandi.'
      );
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  app.post('/api/exam-grader/scan', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Layanan pemeriksa ulangan AI belum dikonfigurasi pada server.' });
      return;
    }

    const body = req.body as {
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

    if (!cleanB64 && !extractedTextFallback && extractedPageImages.length === 0) {
      res.status(400).json({ error: 'File atau foto lembar ulangan belum dipilih.' });
      return;
    }

    const fileBuffer = cleanB64 ? Buffer.from(cleanB64, 'base64') : Buffer.alloc(0);
    if (fileBuffer.length > 15 * 1024 * 1024 && !extractedTextFallback && extractedPageImages.length === 0) {
      res.status(400).json({
        error: 'Ukuran file lembar ulangan maksimal 15 MB.',
      });
      return;
    }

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

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const promptText = [
      `Anda adalah sistem koreksi lembar jawaban ulangan siswa SMP berpresisi tinggi untuk mata pelajaran "${subject}" (Judul Ulangan: "${examTitle}").`,
      'Periksa lembar jawaban siswa pada foto/dokumen berikut dengan kecermatan maksimal dan keluarkan JSON sesuai skema.',
      'Instruksi ketelitian tinggi:',
      '1. Baca nama siswa (studentNameDetected) dan nama kelas (classDetected) pada bagian atas lembar jawaban. Kosongkan "" jika tidak terlihat.',
      effectiveCountHint > 0
        ? `2. Pastikan SEMUA nomor soal dari 1 sampai ${effectiveCountHint} diperiksa berurutan tanpa melompati satu nomor pun (periksa kolom kiri, kolom kanan, atau kotak LJK secara sistematis).`
        : '2. Identifikasi semua nomor soal yang tampak pada lembar jawaban secara berurutan (termasuk tata letak multi-kolom).',
      formattedMasterKeyPrompt
        ? [
            '3. KUNCI JAWABAN MASTER RESMI DARI GURU TELAH TERINTEGRASI:',
            formattedMasterKeyPrompt,
            'TUGAS UTAMA ANDA:',
            '- Untuk setiap nomor soal, baca jawaban yang benar-benar dipilih/ditulis siswa (lingkaran, silang X, centang, garis bawah, atau tulisan tangan/ketikan).',
            '- Jika siswa mencoret satu pilihan lalu memilih/melingkari pilihan lain, ambil pilihan akhir siswa dan beri catatan singkat "Koreksi coretan" di field note.',
            '- Jika siswa tidak menjawab nomor tertentu, isi studentAnswer dengan "" dan status "kosong".',
            '- Untuk soal Pilihan Ganda, tulis huruf opsi jawaban siswa dengan jelas di studentAnswer (mis. "A", "B", "C", "D", atau "E").',
            '- Bandingkan tepat terhadap Kunci Jawaban Master di atas; tulis kunci resmi ke correctAnswer.',
          ].join('\n')
        : '3. Tidak ada kunci jawaban tertulis dari guru. Jika lembar sudah memiliki tanda koreksi guru (centang/silang/skor) ikuti tanda tersebut secara presisi; jika belum ada, evaluasi setiap jawaban siswa secara objektif. Jika gambar buram/ragu, beri status "perlu_cek".',
      '4. Gunakan status persis salah satu dari: "benar", "salah", "kosong", atau "perlu_cek".',
      '5. Tulis ringkasan singkat (summaryNote, 1-2 kalimat bahasa Indonesia) mengenai capaian siswa dan nomor yang perlu diperhatikan.',
      officeOrTextContent ? `\nTEKS LEMBAR JAWABAN SISWA:\n${officeOrTextContent.slice(0, 45000)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const scanParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    if (detected.kind === 'pdf') {
      if (extractedPageImages.length > 0) {
        extractedPageImages.forEach((img) => {
          scanParts.push({
            inlineData: { mimeType: 'image/jpeg', data: img.base64Jpeg },
          });
        });
      } else if (cleanB64 && fileBuffer.length <= 12 * 1024 * 1024) {
        scanParts.push({
          inlineData: { mimeType: 'application/pdf', data: cleanB64 },
        });
      }
    } else if (detected.kind === 'image' && cleanB64) {
      const normalizedImg = await normalizeExamImageForGemini(fileBuffer, detected.normalizedMime, cleanB64);
      scanParts.push({
        inlineData: {
          mimeType: normalizedImg.mimeType,
          data: normalizedImg.data,
        },
      });
    } else if (extractedPageImages.length > 0) {
      extractedPageImages.forEach((img) => {
        scanParts.push({
          inlineData: { mimeType: 'image/jpeg', data: img.base64Jpeg },
        });
      });
    }

    if (scanParts.length === 0 && !officeOrTextContent) {
      res.status(400).json({
        error:
          'Format file belum dapat dibaca langsung. Gunakan foto (JPG/PNG/HEIC/WEBP/TIFF/BMP), PDF, Word (.docx), Excel (.xlsx), atau file teks.',
      });
      return;
    }

    scanParts.push({ text: promptText });

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: scanParts,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              studentNameDetected: { type: Type.STRING },
              classDetected: { type: Type.STRING },
              detectedQuestionCount: { type: Type.INTEGER },
              summaryNote: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.INTEGER },
                    studentAnswer: { type: Type.STRING },
                    correctAnswer: { type: Type.STRING },
                    status: {
                      type: Type.STRING,
                      enum: ['benar', 'salah', 'kosong', 'perlu_cek'],
                    },
                    note: { type: Type.STRING },
                  },
                  required: ['number', 'studentAnswer', 'correctAnswer', 'status'],
                },
              },
            },
            required: ['studentNameDetected', 'detectedQuestionCount', 'summaryNote', 'questions'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}') as {
        studentNameDetected?: unknown;
        classDetected?: unknown;
        detectedQuestionCount?: unknown;
        summaryNote?: unknown;
        questions?: unknown;
      };

      const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions.slice(0, 200) : [];
      const validStatuses = new Set(['benar', 'salah', 'kosong', 'perlu_cek']);
      const questionMap = new Map<
        number,
        {
          number: number;
          studentAnswer: string;
          correctAnswer: string;
          status: 'benar' | 'salah' | 'kosong' | 'perlu_cek';
          note: string;
        }
      >();

      rawQuestions.forEach((item, idx) => {
        const q = (item || {}) as Record<string, unknown>;
        const qNumRaw = Number(q.number);
        const qNum = Number.isFinite(qNumRaw) && qNumRaw > 0 ? Math.round(qNumRaw) : idx + 1;
        const statusStr =
          typeof q.status === 'string' && validStatuses.has(q.status) ? q.status : 'perlu_cek';
        questionMap.set(qNum, {
          number: qNum,
          studentAnswer:
            typeof q.studentAnswer === 'string' && q.studentAnswer.trim()
              ? q.studentAnswer.trim().slice(0, 120)
              : '-',
          correctAnswer:
            typeof q.correctAnswer === 'string' && q.correctAnswer.trim()
              ? q.correctAnswer.trim().slice(0, 120)
              : '-',
          status: statusStr as 'benar' | 'salah' | 'kosong' | 'perlu_cek',
          note: typeof q.note === 'string' ? q.note.trim().slice(0, 160) : '',
        });
      });

      // Verifikasi deterministik 100% terhadap Kunci Jawaban Master (khusus PG & kelengkapan nomor)
      if (structuredKeyItems.length > 0) {
        const blankTokens = new Set(['-', 'kosong', 'tidak dijawab', 'tidak ada', 'blank', '']);
        for (const keyItem of structuredKeyItems) {
          const existingQ = questionMap.get(keyItem.number) || {
            number: keyItem.number,
            studentAnswer: '-',
            correctAnswer: keyItem.answer,
            status: 'kosong' as const,
            note: 'Nomor tidak terbaca / kosong pada lembar',
          };

          // Kunci jawaban selalu disinkronkan langsung dari Master Key
          existingQ.correctAnswer = keyItem.answer.slice(0, 120);

          const stuClean = existingQ.studentAnswer.trim();
          const stuLower = stuClean.toLowerCase();
          if (blankTokens.has(stuLower)) {
            existingQ.studentAnswer = '-';
            existingQ.status = 'kosong';
          } else {
            const keyLetter = extractMcqLetter(keyItem.answer);
            if (keyLetter) {
              const stuLetter = extractMcqLetter(stuClean);
              if (stuLetter) {
                existingQ.studentAnswer = stuLetter;
                existingQ.status = stuLetter === keyLetter ? 'benar' : 'salah';
              }
            }
          }

          questionMap.set(keyItem.number, existingQ);
        }
      }

      const questions = Array.from(questionMap.values()).sort((a, b) => a.number - b.number);

      const detectedCountRaw = Number(parsed.detectedQuestionCount);
      const totalQuestions = Math.max(
        1,
        Math.min(
          200,
          effectiveCountHint > 0
            ? Math.max(effectiveCountHint, questions.length)
            : questions.length > 0
              ? questions.length
              : Number.isFinite(detectedCountRaw) && detectedCountRaw > 0
                ? Math.round(detectedCountRaw)
                : 1
        )
      );

      const correctCount = questions.filter((q) => q.status === 'benar').length;
      const blankCount = questions.filter((q) => q.status === 'kosong').length;
      const wrongCount = Math.max(0, totalQuestions - correctCount - blankCount);

      const score =
        scoringMode === 'per_question'
          ? Math.min(100, Math.round(correctCount * pointsPerCorrect * 10) / 10)
          : Math.min(100, Math.round((correctCount / totalQuestions) * 1000) / 10);

      res.json({
        result: {
          studentNameDetected:
            typeof parsed.studentNameDetected === 'string'
              ? parsed.studentNameDetected.trim().slice(0, 80)
              : '',
          classDetected:
            typeof parsed.classDetected === 'string'
              ? parsed.classDetected.trim().slice(0, 40)
              : '',
          totalQuestions,
          correctCount,
          wrongCount,
          blankCount,
          score,
          passedKkm: score >= kkm,
          summaryNote:
            typeof parsed.summaryNote === 'string'
              ? parsed.summaryNote.trim().slice(0, 600)
              : '',
          questions,
        },
      });
    } catch (err) {
      const mapped = mapPdfErrorToHttp(
        err,
        'Gagal membaca foto lembar ulangan. Pastikan foto terang dan tulisan terbaca jelas.'
      );
      res.status(mapped.status).json({ error: mapped.error });
    }
  });
}
