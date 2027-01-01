import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { clampNum, clampStr, FIELD_LIMITS, generateSafeId } from '../validation';
import {
  DEFAULT_SUBJECTS,
  type ModulAjar,
} from '../../types/pai';

// --- Modul Ajar (Kurikulum Merdeka Fase D) ---
export async function fetchModulAjars(uid: string): Promise<ModulAjar[]> {
  const path = 'modulAjars';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ModulAjar, 'id'>) }))
      .sort(
        (a, b) =>
          a.gradeLevel.localeCompare(b.gradeLevel) ||
          a.semester.localeCompare(b.semester) ||
          a.subject.localeCompare(b.subject) ||
          (a.kdCode || '').localeCompare(b.kdCode || '', 'id', { numeric: true, sensitivity: 'base' }) ||
          a.moduleTitle.localeCompare(b.moduleTitle, 'id', { numeric: true, sensitivity: 'base' })
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function buildSanitizedModulAjarPayload(
  uid: string,
  payload: Omit<ModulAjar, 'id' | 'ownerId'>
) {
  const topicFallback =
    clampStr(payload.topicTitle || 'Materi Pembelajaran', FIELD_LIMITS.topicTitle) ||
    'Materi Pembelajaran';
  const gradeLabel = payload.gradeLevel === '7' ? 'VII' : payload.gradeLevel === '8' ? 'VIII' : 'IX';
  const allocationJp = Math.round(clampNum(payload.allocationJp || 3, 1, 60));
  const meetingCount = Math.round(clampNum(payload.meetingCount || Math.max(1, Math.round(allocationJp / 2)), 1, 30));

  return {
    ownerId: uid,
    subject: clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject),
    gradeLevel: payload.gradeLevel,
    semester: payload.semester,
    elementPai: payload.elementPai,
    kdCode: clampStr(payload.kdCode || '', FIELD_LIMITS.kdCode),
    topicTitle: topicFallback,
    moduleTitle:
      clampStr(payload.moduleTitle || `Modul Ajar: ${topicFallback}`, FIELD_LIMITS.modulTitle) ||
      `Modul Ajar: ${topicFallback}`,
    phase: clampStr(payload.phase || `Fase D (Kelas ${gradeLabel})`, FIELD_LIMITS.modulPhase) || `Fase D (Kelas ${gradeLabel})`,
    allocationJp,
    meetingCount,
    kompetensiAwal:
      clampStr(payload.kompetensiAwal, FIELD_LIMITS.modulKompetensiAwal) ||
      `Peserta didik telah memiliki pemahaman dasar terkait pokok bahasan ${topicFallback}.`,
    profilPelajar:
      clampStr(payload.profilPelajar, FIELD_LIMITS.modulProfilPelajar) ||
      'Beriman, bertakwa kepada Tuhan Yang Maha Esa dan berakhlak mulia; Bernalar kritis; Gotong royong; Mandiri.',
    saranaPrasarana:
      clampStr(payload.saranaPrasarana, FIELD_LIMITS.modulSaranaPrasarana) ||
      'Buku Siswa & Buku Guru, Al-Qur’an/Mushaf, Papan Tulis, LCD Proyektor, LKPD.',
    targetPesertaDidik:
      clampStr(payload.targetPesertaDidik, FIELD_LIMITS.modulTargetPesertaDidik) ||
      'Peserta didik reguler / tipikal SMP.',
    modelPembelajaran:
      clampStr(payload.modelPembelajaran, FIELD_LIMITS.modulModelPembelajaran) ||
      'Discovery Learning / Cooperative Learning (Tatap Muka)',
    capaianPembelajaran:
      clampStr(payload.capaianPembelajaran, FIELD_LIMITS.modulCapaianPembelajaran) ||
      `Peserta didik memahami dan menerapkan konsep ${topicFallback} dalam kehidupan sehari-hari.`,
    tujuanPembelajaran:
      clampStr(payload.tujuanPembelajaran, FIELD_LIMITS.modulTujuanPembelajaran) ||
      `1. Menjelaskan konsep utama ${topicFallback}.\n2. Menerapkan nilai-nilai pembelajaran dalam sikap sehari-hari.`,
    pemahamanBermakna:
      clampStr(payload.pemahamanBermakna, FIELD_LIMITS.modulPemahamanBermakna) ||
      `Memahami ${topicFallback} membentuk karakter religius dan berakhlak mulia dalam kehidupan bermasyarakat.`,
    pertanyaanPemantik:
      clampStr(payload.pertanyaanPemantik, FIELD_LIMITS.modulPertanyaanPemantik) ||
      `1. Mengapa penting mempelajari ${topicFallback}?\n2. Bagaimana wujud penerapannya dalam kehidupan sehari-hari?`,
    kegiatanPembelajaran:
      clampStr(payload.kegiatanPembelajaran, FIELD_LIMITS.modulKegiatanPembelajaran) ||
      `Pendahuluan: Doa, apersepsi, penyampaian tujuan.\nKegiatan Inti: Eksplorasi materi ${topicFallback}, diskusi kelompok, presentasi.\nPenutup: Refleksi, kesimpulan, dan doa penutup.`,
    asesmen:
      clampStr(payload.asesmen, FIELD_LIMITS.modulAsesmen) ||
      'Asesmen Diagnostik (tanya jawab awal), Asesmen Formatif (observasi diskusi & LKPD), dan Asesmen Sumatif (tes tulis/praktik akhir bab).',
    pengayaanRemedial:
      clampStr(payload.pengayaanRemedial, FIELD_LIMITS.modulPengayaanRemedial) ||
      'Pengayaan: Studi kasus dan pendalaman dalil. Remedial: Bimbingan ulang dan latihan terarah bagi siswa di bawah KKTP.',
    refleksi:
      clampStr(payload.refleksi, FIELD_LIMITS.modulRefleksi) ||
      'Refleksi Guru: Evaluasi ketercapaian tujuan dan keaktifan siswa.\nRefleksi Siswa: Menuliskan hal bermakna yang dipelajari hari ini.',
    bahanBacaan:
      clampStr(payload.bahanBacaan, FIELD_LIMITS.modulBahanBacaan) ||
      `Bahan Bacaan Guru dan Peserta Didik: Buku Ajar ${payload.subject || DEFAULT_SUBJECTS[0]} Kelas ${gradeLabel}${payload.pageRange ? ` (${payload.pageRange})` : ''}.`,
    glosarium:
      clampStr(payload.glosarium, FIELD_LIMITS.modulGlosarium) ||
      `${topicFallback}: Pokok bahasan utama pada modul pembelajaran ini.`,
    daftarPustaka:
      clampStr(payload.daftarPustaka, FIELD_LIMITS.modulDaftarPustaka) ||
      `Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi. Buku Panduan Guru dan Siswa ${payload.subject || DEFAULT_SUBJECTS[0]} SMP Kelas ${gradeLabel}.`,
    bookId: clampStr(payload.bookId || '', FIELD_LIMITS.id),
    curriculumItemId: clampStr(payload.curriculumItemId || '', FIELD_LIMITS.id),
    pageRange: clampStr(payload.pageRange || '', FIELD_LIMITS.pageRange),
  };
}

export async function saveModulAjar(
  uid: string,
  payload: Omit<ModulAjar, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('mod');
  const path = `modulAjars/${id}`;
  const clean = buildSanitizedModulAjarPayload(uid, payload);

  try {
    if (existingId) {
      await updateDoc(doc(db, 'modulAjars', id), {
        subject: clean.subject,
        gradeLevel: clean.gradeLevel,
        semester: clean.semester,
        elementPai: clean.elementPai,
        kdCode: clean.kdCode,
        topicTitle: clean.topicTitle,
        moduleTitle: clean.moduleTitle,
        phase: clean.phase,
        allocationJp: clean.allocationJp,
        meetingCount: clean.meetingCount,
        kompetensiAwal: clean.kompetensiAwal,
        profilPelajar: clean.profilPelajar,
        saranaPrasarana: clean.saranaPrasarana,
        targetPesertaDidik: clean.targetPesertaDidik,
        modelPembelajaran: clean.modelPembelajaran,
        capaianPembelajaran: clean.capaianPembelajaran,
        tujuanPembelajaran: clean.tujuanPembelajaran,
        pemahamanBermakna: clean.pemahamanBermakna,
        pertanyaanPemantik: clean.pertanyaanPemantik,
        kegiatanPembelajaran: clean.kegiatanPembelajaran,
        asesmen: clean.asesmen,
        pengayaanRemedial: clean.pengayaanRemedial,
        refleksi: clean.refleksi,
        bahanBacaan: clean.bahanBacaan,
        glosarium: clean.glosarium,
        daftarPustaka: clean.daftarPustaka,
        bookId: clean.bookId,
        curriculumItemId: clean.curriculumItemId,
        pageRange: clean.pageRange,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'modulAjars', id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveModulAjarsBulk(
  uid: string,
  items: Omit<ModulAjar, 'id' | 'ownerId'>[]
): Promise<string[]> {
  if (items.length === 0) return [];
  const path = 'modulAjars';
  const createdIds: string[] = [];
  try {
    const CHUNK = 30;
    const capped = items.slice(0, 100);
    for (let i = 0; i < capped.length; i += CHUNK) {
      const batch = writeBatch(db);
      capped.slice(i, i + CHUNK).forEach((item) => {
        const id = generateSafeId('mod');
        createdIds.push(id);
        const clean = buildSanitizedModulAjarPayload(uid, item);
        batch.set(doc(db, path, id), {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
    return createdIds;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteModulAjar(modulId: string): Promise<void> {
  const path = `modulAjars/${modulId}`;
  try {
    await deleteDoc(doc(db, 'modulAjars', modulId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
