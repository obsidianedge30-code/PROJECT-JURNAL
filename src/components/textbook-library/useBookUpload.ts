import { useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { auth } from '../../lib/firebase';
import {
  saveCurriculumItemsBulk,
  saveLkpdsBulk,
  saveModulAjarsBulk,
  saveTextbook,
} from '../../lib/firestoreService';
import { extractPdfMetadataAndText, type PdfPageImage } from '../../lib/pdfClient';
import { savePdfToLocalCache } from '../../lib/pdfLocalCache';
import { generateSafeId } from '../../lib/validation';
import { subjectUsesPaiElements } from '../../types/pai';
import type { CurriculumItem, LkpdWorksheet, ModulAjar, Textbook } from '../../types/pai';
import {
  isPdfDocument,
  isSupportedBookFile,
  MAX_FILE_BYTES,
  parseResponseSafely,
  uploadFileInChunks,
  type BookFeedback,
  type UploadTextbookApiResponse,
} from './textbookHelpers';

interface UseBookUploadParams {
  uid: string;
  subjects: string[];
  setExpandedBookIds: Dispatch<SetStateAction<Record<string, boolean>>>;
  setFeedback: Dispatch<SetStateAction<BookFeedback | null>>;
  onRefreshAll: () => Promise<void>;
}

export function useBookUpload({
  uid,
  subjects,
  setExpandedBookIds,
  setFeedback,
  onRefreshAll,
}: UseBookUploadParams) {

const [uploadSubject, setUploadSubject] = useState<string>(subjects[0] || '');
const [uploadGrade, setUploadGrade] = useState<'auto' | '7' | '8' | '9'>('auto');
const [uploading, setUploading] = useState(false);
const [uploadStage, setUploadStage] = useState<string>('');
const [isDragActive, setIsDragActive] = useState(false);

const uploadInputRef = useRef<HTMLInputElement | null>(null);

useEffect(() => {
  if (subjects.length > 0 && !subjects.includes(uploadSubject)) {
    setUploadSubject(subjects[0]);
  }
}, [subjects, uploadSubject]);

const handleUploadBookFile = async (file: File) => {
  if (uploading) return;
  setFeedback(null);

  if (!isSupportedBookFile(file)) {
    setFeedback({
      type: 'error',
      message:
        'Format file belum didukung. Gunakan PDF, foto/scan (PNG/JPG/WEBP), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), CSV, HTML, atau TXT.',
    });
    return;
  }

  if (file.size === 0 || file.size > MAX_FILE_BYTES) {
    setFeedback({
      type: 'error',
      message: 'Ukuran file bahan ajar harus antara 1 byte hingga 45 MB.',
    });
    return;
  }

  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    setFeedback({
      type: 'error',
      message: 'Sesi login tidak aktif. Silakan masuk ulang terlebih dahulu.',
    });
    return;
  }

  const resolvedSubject = uploadSubject || subjects[0] || "Pendidikan Al-Qur'an dan Budi Pekerti";
  const bookId = generateSafeId('bk');
  const isPdf = isPdfDocument(file);

  setUploading(true);
  setUploadStage(
    isPdf
      ? 'Memeriksa struktur halaman & daftar isi PDF secara menyeluruh...'
      : `Mempersiapkan dokumen "${file.name}"...`
  );

  try {
    let numPages: number | undefined;
    let outlineTitles: string[] = [];
    let extractedTextFallback = '';
    let pageImages: PdfPageImage[] = [];

    if (isPdf) {
      const clientMeta = await extractPdfMetadataAndText(file, 150000, 16);
      numPages = clientMeta.numPages;
      outlineTitles = clientMeta.outlineTitles;
      extractedTextFallback = clientMeta.extractedText;
      pageImages = clientMeta.pageImages;
    }

    // 2. Unggah file secara bertahap (aman dari batas ukuran body server/proxy)
    await uploadFileInChunks(file, bookId, token, (part, total) => {
      setUploadStage(
        total > 1
          ? `Mengunggah dokumen (bagian ${part} dari ${total})...`
          : 'Mengunggah dokumen ke server...'
      );
    });

    // 3. Analisis seluruh bab/materi buku + susun LKPD & Modul Ajar otomatis di server
    setUploadStage(
      isPdf && numPages
        ? `Membaca ${numPages} halaman, mengekstrak Materi, KD, IPK, LKPD & Modul Ajar per bab...`
        : 'Membaca isi dokumen dengan cermat, menyusun Materi/KD/IPK, LKPD & Modul Ajar...'
    );

    const response = await fetch('/api/textbooks/analyze', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        bookId,
        fileName: file.name,
        mimeType: file.type || '',
        subject: resolvedSubject,
        gradeLevel: uploadGrade,
        numPages,
        outlineTitles,
        extractedTextFallback,
        pageImages,
      }),
    });

    const payload = await parseResponseSafely<UploadTextbookApiResponse>(response);
    if (!response.ok || !Array.isArray(payload.chapters)) {
      throw new Error(
        payload.error ||
          'Gagal membaca dokumen bahan ajar. Pastikan file tidak rusak atau terkunci kata sandi.'
      );
    }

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
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Terjadi kendala saat mengunggah dan membaca dokumen.';
    setFeedback({ type: 'error', message: msg });
  } finally {
    setUploading(false);
    setUploadStage('');
    if (uploadInputRef.current) {
      uploadInputRef.current.value = '';
    }
  }
};

return {
  uploadSubject,
  setUploadSubject,
  uploadGrade,
  setUploadGrade,
  uploading,
  uploadStage,
  isDragActive,
  setIsDragActive,
  uploadInputRef,
  handleUploadBookFile,
};
}
