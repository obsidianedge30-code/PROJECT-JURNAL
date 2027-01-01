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
import { ModulAjarDraftOutput, TextbookChapterOutput } from '../lib/lkpdEngine.ts';
import { buildDeterministicModulAjarFallback, generateModulAjarsBatchWithAi } from '../lib/modulAjarEngine.ts';
import { readTextbookMeta } from '../lib/textbookStorage.ts';

export function registerModulAjarRoutes(app: express.Express): void {
  app.post('/api/modul-ajar/generate', async (req: Request, res: Response) => {
    const uid = await verifyBearerUid(req, res);
    if (!uid) return;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Layanan pembuat Modul Ajar belum dikonfigurasi pada server.' });
      return;
    }

    const body = req.body as {
      bookId?: unknown;
      bookTitle?: unknown;
      subject?: unknown;
      gradeLevel?: unknown;
      chapters?: unknown;
      semester?: unknown;
      elementPai?: unknown;
      kdCode?: unknown;
      topicTitle?: unknown;
      competencyBasic?: unknown;
      indicators?: unknown;
      subMaterials?: unknown;
      allocationJp?: unknown;
      pageRange?: unknown;
    };

    const subject =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 100)
        : "Pendidikan Al-Qur'an dan Budi Pekerti";
    const gradeLevel =
      body.gradeLevel === '8' || body.gradeLevel === '9' ? body.gradeLevel : '7';
    const bookId = typeof body.bookId === 'string' ? body.bookId.trim().slice(0, 120) : '';
    const storedMeta = bookId ? readTextbookMeta(uid, bookId) : null;
    const bookTitle =
      typeof body.bookTitle === 'string' && body.bookTitle.trim()
        ? body.bookTitle.trim().slice(0, 160)
        : storedMeta?.fileName || 'Buku Ajar Kurikulum Merdeka';

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    // Mode A: Pembuatan massal seluruh bab dari buku ajar
    if (Array.isArray(body.chapters) && body.chapters.length > 0) {
      const sanitizedChapters: TextbookChapterOutput[] = body.chapters
        .slice(0, 30)
        .map((rawCh, idx) => {
          const ch = (rawCh || {}) as Record<string, unknown>;
          const tTitle =
            typeof ch.topicTitle === 'string' && ch.topicTitle.trim()
              ? ch.topicTitle.trim().slice(0, 160)
              : `Materi Bab ${idx + 1}`;
          const el = (ALLOWED_PAI_ELEMENTS as readonly string[]).includes(String(ch.elementPai || ''))
            ? (ch.elementPai as (typeof ALLOWED_PAI_ELEMENTS)[number])
            : 'Umum';
          const sem: 'Ganjil' | 'Genap' = ch.semester === 'Genap' ? 'Genap' : 'Ganjil';
          const jpNum = Number(ch.allocationJp);
          return {
            kdCode: typeof ch.kdCode === 'string' ? ch.kdCode.trim().slice(0, 30) : `Bab ${idx + 1}`,
            topicTitle: tTitle,
            semester: sem,
            elementPai: el,
            competencyBasic:
              typeof ch.competencyBasic === 'string' && ch.competencyBasic.trim()
                ? ch.competencyBasic.trim().slice(0, 800)
                : `Memahami dan menerapkan materi ${tTitle}.`,
            indicators:
              typeof ch.indicators === 'string' && ch.indicators.trim()
                ? ch.indicators.trim().slice(0, 1500)
                : `1. Memahami konsep ${tTitle}.`,
            subMaterials: typeof ch.subMaterials === 'string' ? ch.subMaterials.trim().slice(0, 1500) : '',
            pageRange: typeof ch.pageRange === 'string' ? ch.pageRange.trim().slice(0, 40) : '',
            allocationJp: Number.isFinite(jpNum) ? Math.max(1, Math.min(60, Math.round(jpNum))) : 6,
          };
        });

      const extraText = storedMeta?.extractedText?.slice(0, 9000) || '';
      const out: ModulAjarDraftOutput[] = [];
      const CHUNK = 4;
      for (let i = 0; i < sanitizedChapters.length; i += CHUNK) {
        const slice = sanitizedChapters.slice(i, i + CHUNK);
        try {
          const batchOut = await generateModulAjarsBatchWithAi(ai, {
            bookTitle,
            subject,
            gradeLevel,
            chapters: slice,
            extraContext: extraText,
          });
          out.push(...batchOut);
        } catch (err) {
          console.warn('[Modul Ajar Bulk Generate] Fallback batch:', err);
          out.push(
            ...slice.map((ch) =>
              buildDeterministicModulAjarFallback(ch, subject, gradeLevel, bookTitle)
            )
          );
        }
      }
      res.json({ modulAjars: out });
      return;
    }

    // Mode B: Pembuatan tunggal untuk 1 bab
    const topicTitle = typeof body.topicTitle === 'string' ? body.topicTitle.trim().slice(0, 160) : '';
    if (!topicTitle) {
      res.status(400).json({ error: 'Judul materi pokok wajib diisi untuk menyusun Modul Ajar.' });
      return;
    }

    const semester: 'Ganjil' | 'Genap' = body.semester === 'Genap' ? 'Genap' : 'Ganjil';
    const elementPai = (ALLOWED_PAI_ELEMENTS as readonly string[]).includes(String(body.elementPai || ''))
      ? (body.elementPai as (typeof ALLOWED_PAI_ELEMENTS)[number])
      : 'Umum';
    const kdCode = typeof body.kdCode === 'string' ? body.kdCode.trim().slice(0, 30) : 'Bab';
    const competencyBasic =
      typeof body.competencyBasic === 'string' ? body.competencyBasic.trim().slice(0, 800) : '';
    const indicators =
      typeof body.indicators === 'string' ? body.indicators.trim().slice(0, 1500) : '';
    const subMaterials =
      typeof body.subMaterials === 'string' ? body.subMaterials.trim().slice(0, 1500) : '';
    const pageRange = typeof body.pageRange === 'string' ? body.pageRange.trim().slice(0, 40) : '';
    const allocationJp =
      typeof body.allocationJp === 'number' && Number.isFinite(body.allocationJp)
        ? Math.max(1, Math.min(60, Math.round(body.allocationJp)))
        : 6;

    let extraContext = '';
    if (storedMeta?.extractedText) {
      const text = storedMeta.extractedText;
      const lowerText = text.toLowerCase();
      const searchKeyword = topicTitle.split(/\s+/).slice(0, 3).join(' ').toLowerCase();
      const matchIdx = searchKeyword ? lowerText.indexOf(searchKeyword) : -1;
      extraContext =
        matchIdx >= 0
          ? text.slice(Math.max(0, matchIdx - 600), matchIdx + 8000)
          : text.slice(0, 8000);
    }

    const chapterObj: TextbookChapterOutput = {
      kdCode,
      topicTitle,
      semester,
      elementPai,
      competencyBasic: competencyBasic || `Memahami dan menerapkan materi ${topicTitle}.`,
      indicators: indicators || `1. Memahami konsep dan penerapan ${topicTitle}.`,
      subMaterials,
      pageRange,
      allocationJp,
    };

    try {
      const [generated] = await generateModulAjarsBatchWithAi(ai, {
        bookTitle: bookId ? bookTitle : topicTitle,
        subject,
        gradeLevel,
        chapters: [chapterObj],
        extraContext,
      });
      res.json({ modulAjar: generated });
    } catch (err) {
      console.warn('[Modul Ajar Generate] Menggunakan fallback setelah error:', err);
      res.json({
        modulAjar: buildDeterministicModulAjarFallback(chapterObj, subject, gradeLevel, bookTitle),
      });
    }
  });
}
