import express from 'express';
import { handleParseExamAnswerKey } from '../lib/examGraderParseKey.ts';
import { handleScanExamSheets } from '../lib/examGraderScan.ts';

export function registerExamGraderRoutes(app: express.Express): void {
  app.post('/api/exam-grader/parse-key', handleParseExamAnswerKey);
  app.post('/api/exam-grader/scan', handleScanExamSheets);
}
