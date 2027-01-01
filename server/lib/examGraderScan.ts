import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { mapPdfErrorToHttp } from '../lib/parsing.ts';
import { verifyBearerUid } from '../lib/contentCore.ts';
import { extractMcqLetter, normalizeExamImageForGemini } from '../lib/examGraderCore.ts';

import { parseExamScanPayload } from './examGraderScanPayload.ts';

export async function handleScanExamSheets(req: Request, res: Response): Promise<void> {
  const uid = await verifyBearerUid(req, res);
  if (!uid) return;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Layanan pemeriksa ulangan AI belum dikonfigurasi pada server.' });
    return;
  }

  const scanPayload = await parseExamScanPayload(req.body);
  if (scanPayload.missingInput) {
    res.status(400).json({ error: 'File atau foto lembar ulangan belum dipilih.' });
    return;
  }
  if (scanPayload.fileTooLarge) {
    res.status(400).json({ error: 'Ukuran file lembar ulangan maksimal 15 MB.' });
    return;
  }
  const {
    cleanB64, extractedPageImages, fileBuffer, detected, officeOrTextContent,
    examTitle, subject, scoringMode, pointsPerCorrect, kkm,
    structuredKeyItems, effectiveCountHint, formattedMasterKeyPrompt,
  } = scanPayload;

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
}
