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

import { firebaseApp } from '../config.ts';

export const TEXTBOOKS_ROOT = path.resolve(import.meta.dirname, '..', '..', '.data', 'textbooks');
export const ALLOWED_PAI_ELEMENTS = [
  "Al-Qur'an dan Hadis",
  'Akidah',
  'Akhlak',
  'Fikih',
  'Sejarah Peradaban Islam',
  'Umum',
] as const;

export const verifyBearerUid = async (req: Request, res: Response): Promise<string | null> => {
  const authHeader = req.headers.authorization || '';
  const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/);
  if (!tokenMatch) {
    res.status(401).json({ error: 'Sesi autentikasi tidak ditemukan. Silakan masuk ulang.' });
    return null;
  }
  try {
    const decoded = await getAuth(firebaseApp).verifyIdToken(tokenMatch[1]);
    if (!decoded.email_verified) {
      res.status(403).json({ error: 'Email akun Google belum terverifikasi.' });
      return null;
    }
    return decoded.uid;
  } catch {
    res.status(401).json({ error: 'Token sesi tidak valid atau kedaluwarsa. Silakan muat ulang halaman.' });
    return null;
  }
};

export const resolveSafeTextbookPath = (uid: string, bookId: string, ext = '.pdf'): string | null => {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || !/^[a-zA-Z0-9_-]{4,128}$/.test(bookId)) {
    return null;
  }
  const userDir = path.resolve(TEXTBOOKS_ROOT, uid);
  const targetPath = path.resolve(userDir, `${bookId}${ext}`);
  if (!targetPath.startsWith(userDir + path.sep)) return null;
  return targetPath;
};

export const decodeHeaderStr = (val: unknown, fallback: string, maxLen: number): string => {
  if (typeof val !== 'string' || !val.trim()) return fallback;
  try {
    return decodeURIComponent(val).trim().slice(0, maxLen) || fallback;
  } catch {
    return val.trim().slice(0, maxLen) || fallback;
  }
};

