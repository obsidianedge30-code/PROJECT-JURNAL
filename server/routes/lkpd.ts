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

import { ALLOWED_PAI_ELEMENTS, verifyBearerUid } from '../lib/contentCore.ts';
import { TextbookChapterOutput, buildDeterministicLkpdFallback, generateLkpdsBatchWithAi } from '../lib/lkpdEngine.ts';
import { readTextbookMeta } from '../lib/textbookStorage.ts';

export function registerLkpdRoutes(app: express.Express): void {
  app.post('/api/lkpd/generate', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Layanan pembuat LKPD belum dikonfigurasi pada server.' });
      return;
    }

    const body = req.body as {
      subject?: unknown;
      gradeLevel?: unknown;
      semester?: unknown;
      elementPai?: unknown;
      kdCode?: unknown;
      topicTitle?: unknown;
      competencyBasic?: unknown;
      indicators?: unknown;
      subMaterials?: unknown;
      allocationJp?: unknown;
      pageRange?: unknown;
      bookId?: unknown;
    };

    const topicTitle = typeof body.topicTitle === 'string' ? body.topicTitle.trim().slice(0, 160) : '';
    const competencyBasic =
      typeof body.competencyBasic === 'string' ? body.competencyBasic.trim().slice(0, 800) : '';
    const indicators =
      typeof body.indicators === 'string' ? body.indicators.trim().slice(0, 1500) : '';

    if (!topicTitle) {
      res.status(400).json({ error: 'Judul materi pokok wajib diisi untuk membuat LKPD.' });
      return;
    }

    const subject =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 100)
        : "Pendidikan Al-Qur'an dan Budi Pekerti";
    const gradeLevel =
      body.gradeLevel === '8' || body.gradeLevel === '9' ? body.gradeLevel : '7';
    const semester: 'Ganjil' | 'Genap' = body.semester === 'Genap' ? 'Genap' : 'Ganjil';
    const elementPai = (ALLOWED_PAI_ELEMENTS as readonly string[]).includes(String(body.elementPai || ''))
      ? (body.elementPai as (typeof ALLOWED_PAI_ELEMENTS)[number])
      : 'Umum';
    const kdCode = typeof body.kdCode === 'string' ? body.kdCode.trim().slice(0, 30) : '';
    const subMaterials =
      typeof body.subMaterials === 'string' ? body.subMaterials.trim().slice(0, 1500) : '';
    const pageRange = typeof body.pageRange === 'string' ? body.pageRange.trim().slice(0, 40) : '';
    const allocationJp =
      typeof body.allocationJp === 'number' && Number.isFinite(body.allocationJp)
        ? Math.max(1, Math.min(60, Math.round(body.allocationJp)))
        : 6;
    const bookId = typeof body.bookId === 'string' ? body.bookId.trim().slice(0, 120) : '';

    let extraContext = '';
    if (bookId) {
      const meta = readTextbookMeta(uid, bookId);
      if (meta?.extractedText) {
        const text = meta.extractedText;
        const lowerText = text.toLowerCase();
        const searchKeyword = topicTitle.split(/\s+/).slice(0, 3).join(' ').toLowerCase();
        const matchIdx = searchKeyword ? lowerText.indexOf(searchKeyword) : -1;
        if (matchIdx >= 0) {
          extraContext = text.slice(Math.max(0, matchIdx - 600), matchIdx + 7000);
        } else {
          extraContext = text.slice(0, 7000);
        }
      }
    }

    const chapterObj: TextbookChapterOutput = {
      kdCode: kdCode || 'KD',
      topicTitle,
      semester,
      elementPai,
      competencyBasic: competencyBasic || `Memahami dan menerapkan materi ${topicTitle}.`,
      indicators: indicators || `1. Memahami konsep dan penerapan ${topicTitle}.`,
      subMaterials,
      pageRange,
      allocationJp,
    };

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    try {
      const [generated] = await generateLkpdsBatchWithAi(ai, {
        bookTitle: bookId ? (readTextbookMeta(uid, bookId)?.fileName || topicTitle) : topicTitle,
        subject,
        gradeLevel,
        chapters: [chapterObj],
        extraContext,
      });
      res.json({ lkpd: generated });
    } catch (err) {
      console.warn('[LKPD Generate] Menggunakan fallback setelah error:', err);
      res.json({
        lkpd: buildDeterministicLkpdFallback(chapterObj, subject, gradeLevel),
      });
    }
  });
}
