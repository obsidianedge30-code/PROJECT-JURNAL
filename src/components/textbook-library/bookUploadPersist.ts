import type { Dispatch, SetStateAction } from 'react';
import {
  saveCurriculumItemsBulk,
  saveLkpdsBulk,
  saveModulAjarsBulk,
  saveTextbook,
} from '../../lib/firestoreService';
import { savePdfToLocalCache } from '../../lib/pdfLocalCache';
import { subjectUsesPaiElements } from '../../types/pai';
import type { CurriculumItem, LkpdWorksheet, ModulAjar, Textbook } from '../../types/pai';
import type { BookFeedback, UploadTextbookApiResponse } from './textbookHelpers';

export interface PersistAnalyzedTextbookArgs {
  uid: string;
  bookId: string;
  file: File;
  resolvedSubject: string;
  uploadGrade: 'auto' | '7' | '8' | '9';
  payload: UploadTextbookApiResponse;
  numPages?: number;
  setUploadStage: Dispatch<SetStateAction<string>>;
  setFeedback: Dispatch<SetStateAction<BookFeedback | null>>;
  setExpandedBookIds: Dispatch<SetStateAction<Record<string, boolean>>>;
  onRefreshAll: () => Promise<void>;
}

export async function persistAnalyzedTextbook(args: PersistAnalyzedTextbookArgs): Promise<void> {
  const {
    uid, bookId, file, resolvedSubject, uploadGrade, payload, numPages,
    setUploadStage, setFeedback, setExpandedBookIds, onRefreshAll,
  } = args;
  setUploadStage('Menyimpan file, daftar Materi/KD/IPK, LKPD & Modul Ajar ke database...');

  const detectedGrade: '7' | '8' | '9' =
    uploadGrade !== 'auto'
      ? uploadGrade
      : payload.detectedGradeLevel === '8' || payload.detectedGradeLevel === '9'
        ? payload.detectedGradeLevel
        : '7';

  const usesElements = subjectUsesPaiElements(resolvedSubject);

  const chapterItems: Omit<CurriculumItem, 'id' | 'ownerId'>[] = payload.chapters.map((ch) => ({
    subject: resolvedSubject,
    gradeLevel: detectedGrade,
    semester: ch.semester === 'Genap' ? 'Genap' : 'Ganjil',
    elementPai: usesElements
      ? ch.elementPai === 'Umum'
        ? "Al-Qur'an dan Hadis"
        : ch.elementPai
      : 'Umum',
    kdCode: ch.kdCode || '',
    topicTitle: ch.topicTitle,
    competencyBasic: ch.competencyBasic,
    indicators: ch.indicators,
    subMaterials: ch.subMaterials || '',
    allocationJp: ch.allocationJp || 6,
    bookId,
    pageRange: ch.pageRange || '',
  }));

  const bookPayload: Omit<Textbook, 'id' | 'ownerId'> = {
    title: payload.bookTitle || file.name.replace(/\.[a-z0-9]{1,8}$/i, ''),
    fileName: file.name,
    subject: resolvedSubject,
    gradeLevel: detectedGrade,
    authorOrPublisher: payload.authorOrPublisher || '',
    summary: payload.bookSummary || '',
    chapterCount: chapterItems.length,
    fileSizeBytes: payload.fileSizeBytes || file.size,
  };

  await savePdfToLocalCache(bookId, file);
  await saveTextbook(uid, bookId, bookPayload);
  const createdCurriculumIds = await saveCurriculumItemsBulk(uid, chapterItems);

  const lkpdPayloads: Omit<LkpdWorksheet, 'id' | 'ownerId'>[] = payload.chapters.map(
    (ch, idx) => {
      const item = chapterItems[idx];
      const draft = ch.lkpd;
      return {
        subject: item.subject,
        gradeLevel: item.gradeLevel,
        semester: item.semester,
        elementPai: item.elementPai,
        kdCode: item.kdCode || '',
        topicTitle: item.topicTitle,
        lkpdTitle: draft?.lkpdTitle || `LKPD: ${item.topicTitle}`,
        competencyBasic: item.competencyBasic,
        indicators: item.indicators,
        learningObjectives:
          draft?.learningObjectives ||
          `Peserta didik mampu memahami dan menerapkan materi ${item.topicTitle}.`,
        toolsAndMaterials:
          draft?.toolsAndMaterials || '1. Buku Ajar & Al-Qur’an\n2. Alat tulis',
        workSteps:
          draft?.workSteps ||
          '1. Bacalah tujuan pembelajaran dan materi pokok dengan cermat.\n2. Kerjakan seluruh tugas dan pertanyaan pada LKPD ini secara mandiri atau berkelompok.',
        activitiesAndQuestions:
          draft?.activitiesAndQuestions ||
          `1. Jelaskan pokok pembahasan pada materi "${item.topicTitle}"!\n2. Tuliskan contoh penerapan materi ini dalam kehidupan sehari-hari!`,
        assessmentRubric:
          draft?.assessmentRubric ||
          'Ketepatan konsep (40%), analisis & contoh (35%), kerapian & sikap kerja (25%).',
        estimatedMinutes: draft?.estimatedMinutes || 60,
        bookId,
        curriculumItemId: createdCurriculumIds[idx] || '',
        pageRange: item.pageRange || '',
      };
    }
  );

  const gradeRoman = detectedGrade === '7' ? 'VII' : detectedGrade === '8' ? 'VIII' : 'IX';
  const modulPayloads: Omit<ModulAjar, 'id' | 'ownerId'>[] = payload.chapters.map(
    (ch, idx) => {
      const item = chapterItems[idx];
      const draft = ch.modulAjar;
      const fallbackMeetings = Math.max(1, Math.round((item.allocationJp || 4) / 2));
      return {
        subject: item.subject,
        gradeLevel: item.gradeLevel,
        semester: item.semester,
        elementPai: item.elementPai,
        kdCode: item.kdCode || '',
        topicTitle: item.topicTitle,
        moduleTitle:
          draft?.moduleTitle ||
          `Modul Ajar ${item.kdCode ? `${item.kdCode}: ` : ''}${item.topicTitle}`,
        phase: draft?.phase || `Fase D (Kelas ${gradeRoman})`,
        allocationJp: item.allocationJp || 6,
        meetingCount: draft?.meetingCount || fallbackMeetings,
        kompetensiAwal:
          draft?.kompetensiAwal ||
          `Peserta didik telah memiliki pengetahuan awal terkait pokok materi ${item.topicTitle}.`,
        profilPelajar:
          draft?.profilPelajar ||
          'Beriman, bertakwa kepada Tuhan Yang Maha Esa, dan berakhlak mulia; Bernalar kritis; Gotong royong; Mandiri.',
        saranaPrasarana:
          draft?.saranaPrasarana ||
          `Buku "${bookPayload.title}"${item.pageRange ? ` (${item.pageRange})` : ''}, Mushaf Al-Qur’an, papan tulis, dan LKPD.`,
        targetPesertaDidik:
          draft?.targetPesertaDidik || `Peserta didik reguler / tipikal Kelas ${gradeRoman} SMP.`,
        modelPembelajaran:
          draft?.modelPembelajaran || 'Discovery Learning & Cooperative Learning (Tatap Muka)',
        capaianPembelajaran: draft?.capaianPembelajaran || item.competencyBasic,
        tujuanPembelajaran: draft?.tujuanPembelajaran || item.indicators,
        pemahamanBermakna:
          draft?.pemahamanBermakna ||
          `Memahami ${item.topicTitle} menumbuhkan karakter religius dan akhlak mulia.`,
        pertanyaanPemantik:
          draft?.pertanyaanPemantik ||
          `1. Mengapa materi ${item.topicTitle} penting dipelajari?\n2. Bagaimana penerapannya di lingkungan sekolah?`,
        kegiatanPembelajaran:
          draft?.kegiatanPembelajaran ||
          `Pendahuluan: Doa, apersepsi, tujuan belajar.\nKegiatan Inti: Eksplorasi materi ${item.topicTitle} dari buku ajar${item.pageRange ? ` (${item.pageRange})` : ''}.\nPenutup: Refleksi & doa penutup.`,
        asesmen:
          draft?.asesmen ||
          'Asesmen Diagnostik (awal), Formatif (proses & LKPD), dan Sumatif (akhir bab).',
        pengayaanRemedial:
          draft?.pengayaanRemedial ||
          'Pengayaan bagi siswa melampaui KKTP dan Remedial bimbingan terarah bagi siswa di bawah KKTP.',
        refleksi:
          draft?.refleksi ||
          'Refleksi guru dan peserta didik setelah penyelesaian seluruh pertemuan.',
        bahanBacaan:
          draft?.bahanBacaan ||
          `Buku "${bookPayload.title}"${item.pageRange ? ` (${item.pageRange})` : ''}.`,
        glosarium:
          draft?.glosarium || `${item.topicTitle}: Tema pembelajaran utama pada bab ini.`,
        daftarPustaka:
          draft?.daftarPustaka ||
          `${bookPayload.title}. Kemendikbudristek RI & Al-Qur’an Terjemah Kemenag RI.`,
        bookId,
        curriculumItemId: createdCurriculumIds[idx] || '',
        pageRange: item.pageRange || '',
      };
    }
  );

  await Promise.all([
    saveLkpdsBulk(uid, lkpdPayloads),
    saveModulAjarsBulk(uid, modulPayloads),
  ]);
  await onRefreshAll();

  setExpandedBookIds((prev) => ({ ...prev, [bookId]: true }));
  const pagesNote = numPages ? ` (${numPages} halaman)` : '';
  setFeedback({
    type: 'success',
    message: `"${bookPayload.title}" berhasil dibaca${pagesNote}. ${chapterItems.length} bab masuk otomatis ke Materi, ${lkpdPayloads.length} LKPD, dan ${modulPayloads.length} Modul Ajar lengkap siap unduh telah dibuat.`,
    book: { id: bookId, ownerId: uid, ...bookPayload },
  });
}
