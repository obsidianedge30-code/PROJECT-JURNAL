import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { MAX_TEXT_CHARS } from '../config.ts';
import { mapPdfErrorToHttp } from '../lib/parsing.ts';
import { verifyBearerUid } from '../lib/contentCore.ts';
import { extractMcqLetter, type ServerAnswerKeyItem } from '../lib/examGraderCore.ts';

import { buildAnswerKeyPromptParts } from '../lib/examGraderParseKeyPrompt.ts';

export async function handleParseExamAnswerKey(req: Request, res: Response): Promise<void> {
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

  const promptParts = await buildAnswerKeyPromptParts({
    body, fileName, rawMime, fileBuffer, cleanB64, extractedTextFallback, extractedPageImages,
  });
  if (!promptParts) {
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
}
