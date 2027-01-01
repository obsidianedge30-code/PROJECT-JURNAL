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
  type LkpdWorksheet,
} from '../../types/pai';

// --- LKPD (Lembar Kerja Peserta Didik) ---
export async function fetchLkpds(uid: string): Promise<LkpdWorksheet[]> {
  const path = 'lkpds';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<LkpdWorksheet, 'id'>) }))
      .sort(
        (a, b) =>
          a.gradeLevel.localeCompare(b.gradeLevel) ||
          a.semester.localeCompare(b.semester) ||
          a.subject.localeCompare(b.subject) ||
          (a.kdCode || '').localeCompare(b.kdCode || '', 'id', { numeric: true, sensitivity: 'base' }) ||
          a.lkpdTitle.localeCompare(b.lkpdTitle, 'id', { numeric: true, sensitivity: 'base' })
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function buildSanitizedLkpdPayload(
  uid: string,
  payload: Omit<LkpdWorksheet, 'id' | 'ownerId'>
) {
  const topicFallback = clampStr(payload.topicTitle || 'Materi Pembelajaran', FIELD_LIMITS.topicTitle) || 'Materi Pembelajaran';
  const kdDescFallback =
    clampStr(payload.competencyBasic, FIELD_LIMITS.competencyBasic) ||
    `Memahami dan menerapkan materi ${topicFallback}.`;
  const indicatorsFallback =
    clampStr(payload.indicators, FIELD_LIMITS.indicators) ||
    `1. Memahami pokok bahasan ${topicFallback}.`;
  const objectivesFallback =
    clampStr(payload.learningObjectives, FIELD_LIMITS.lkpdObjectives) ||
    `Peserta didik mampu memahami dan mempraktikkan materi ${topicFallback}.`;
  const stepsFallback =
    clampStr(payload.workSteps, FIELD_LIMITS.lkpdSteps) ||
    '1. Bacalah tujuan pembelajaran dan materi pokok dengan cermat.\n2. Diskusikan dan kerjakan tugas pada LKPD secara mandiri atau berkelompok.\n3. Kumpulkan hasil pekerjaan kepada guru.';
  const activitiesFallback =
    clampStr(payload.activitiesAndQuestions, FIELD_LIMITS.lkpdActivities) ||
    `Aktivitas: Jawablah pertanyaan pemahaman mengenai ${topicFallback}.`;
  const rubricFallback =
    clampStr(payload.assessmentRubric, FIELD_LIMITS.lkpdRubric) ||
    'Penilaian meliputi ketepatan jawaban (50%), kelengkapan uraian (30%), dan kerapian/sikap kerja (20%).';

  return {
    ownerId: uid,
    subject: clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject),
    gradeLevel: payload.gradeLevel,
    semester: payload.semester,
    elementPai: payload.elementPai,
    kdCode: clampStr(payload.kdCode || '', FIELD_LIMITS.kdCode),
    topicTitle: topicFallback,
    lkpdTitle:
      clampStr(payload.lkpdTitle || `LKPD: ${topicFallback}`, FIELD_LIMITS.lkpdTitle) ||
      `LKPD: ${topicFallback}`,
    competencyBasic: kdDescFallback,
    indicators: indicatorsFallback,
    learningObjectives: objectivesFallback,
    toolsAndMaterials: clampStr(payload.toolsAndMaterials || '', FIELD_LIMITS.lkpdTools),
    workSteps: stepsFallback,
    activitiesAndQuestions: activitiesFallback,
    assessmentRubric: rubricFallback,
    estimatedMinutes: Math.round(clampNum(payload.estimatedMinutes || 60, 10, 240)),
    bookId: clampStr(payload.bookId || '', FIELD_LIMITS.id),
    curriculumItemId: clampStr(payload.curriculumItemId || '', FIELD_LIMITS.id),
    pageRange: clampStr(payload.pageRange || '', FIELD_LIMITS.pageRange),
  };
}

export async function saveLkpd(
  uid: string,
  payload: Omit<LkpdWorksheet, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('lkpd');
  const path = `lkpds/${id}`;
  const clean = buildSanitizedLkpdPayload(uid, payload);

  try {
    if (existingId) {
      await updateDoc(doc(db, 'lkpds', id), {
        subject: clean.subject,
        gradeLevel: clean.gradeLevel,
        semester: clean.semester,
        elementPai: clean.elementPai,
        kdCode: clean.kdCode,
        topicTitle: clean.topicTitle,
        lkpdTitle: clean.lkpdTitle,
        competencyBasic: clean.competencyBasic,
        indicators: clean.indicators,
        learningObjectives: clean.learningObjectives,
        toolsAndMaterials: clean.toolsAndMaterials,
        workSteps: clean.workSteps,
        activitiesAndQuestions: clean.activitiesAndQuestions,
        assessmentRubric: clean.assessmentRubric,
        estimatedMinutes: clean.estimatedMinutes,
        bookId: clean.bookId,
        curriculumItemId: clean.curriculumItemId,
        pageRange: clean.pageRange,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'lkpds', id), {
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

export async function saveLkpdsBulk(
  uid: string,
  items: Omit<LkpdWorksheet, 'id' | 'ownerId'>[]
): Promise<string[]> {
  if (items.length === 0) return [];
  const path = 'lkpds';
  const createdIds: string[] = [];
  try {
    const CHUNK = 40;
    const capped = items.slice(0, 100);
    for (let i = 0; i < capped.length; i += CHUNK) {
      const batch = writeBatch(db);
      capped.slice(i, i + CHUNK).forEach((item) => {
        const id = generateSafeId('lkpd');
        createdIds.push(id);
        const clean = buildSanitizedLkpdPayload(uid, item);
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

export async function deleteLkpd(lkpdId: string): Promise<void> {
  const path = `lkpds/${lkpdId}`;
  try {
    await deleteDoc(doc(db, 'lkpds', lkpdId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
