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


export interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

export const configPath = path.resolve(import.meta.dirname, '..', 'firebase-applet-config.json');
export const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;

export const firebaseApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });

export const PORT = Number(process.env.PORT) || 3000;
export const MAX_UPLOAD_BYTES = 18 * 1024 * 1024; // 18 MB decoded untuk unggahan langsung Kaldik
export const MAX_TEXTBOOK_BYTES = 45 * 1024 * 1024; // 45 MB untuk unggahan bertahap Buku Ajar
export const MAX_UNCOMPRESSED_ZIP_ENTRY_BYTES = 30 * 1024 * 1024;
export const MAX_TEXT_CHARS = 180000;

export const KALDIK_CATEGORIES = [
  'Hari Efektif',
  'Hari Libur',
  'Ujian / Asesmen',
  'Kegiatan Sekolah',
  'Pembagian Rapor',
  'Libur Semester',
] as const;

export type KaldikCategory = (typeof KALDIK_CATEGORIES)[number];

export interface ParsedKaldikEvent {
  title: string;
  startDate: string;
  endDate: string;
  category: KaldikCategory;
  semester: 'Ganjil' | 'Genap';
  notes: string;
}

export interface ParsedKaldikPayload {
  academicYear: string;
  sourceTitle: string;
  summary: string;
  events: ParsedKaldikEvent[];
}
