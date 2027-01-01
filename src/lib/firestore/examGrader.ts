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
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { clampNum, clampStr, FIELD_LIMITS, generateSafeId, getTodayIsoDate } from '../validation';
import {
  DEFAULT_SUBJECTS,
  type ExamAnswerKey,
  type ExamAnswerKeyItem,
  type ExamGradingRecord,
} from '../../types/pai';

// --- Exam Gradings (Periksa Ulangan Foto) ---
export async function fetchExamGradings(uid: string): Promise<ExamGradingRecord[]> {
  const path = 'examGradings';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ExamGradingRecord, 'id'>) }))
      .sort((a, b) => b.date.localeCompare(a.date) || a.studentName.localeCompare(b.studentName));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveExamGrading(
  uid: string,
  payload: Omit<ExamGradingRecord, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('exm');
  const path = `examGradings/${id}`;

  const clean = {
    ownerId: uid,
    examTitle: clampStr(payload.examTitle || 'Ulangan Harian', FIELD_LIMITS.examTitle) || 'Ulangan Harian',
    subject: clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject) || DEFAULT_SUBJECTS[0],
    classId: clampStr(payload.classId || '', FIELD_LIMITS.id),
    className: clampStr(payload.className || '', FIELD_LIMITS.className),
    studentId: clampStr(payload.studentId || '', FIELD_LIMITS.id),
    studentName: clampStr(payload.studentName || 'Siswa', FIELD_LIMITS.studentName) || 'Siswa',
    date: payload.date || getTodayIsoDate(),
    kkm: clampNum(payload.kkm, 0, 100),
    scoringMode: payload.scoringMode === 'auto_100' ? 'auto_100' : 'per_question',
    pointsPerCorrect: clampNum(payload.pointsPerCorrect, 0.1, 100),
    totalQuestions: Math.round(clampNum(payload.totalQuestions, 1, 200)),
    correctCount: Math.round(clampNum(payload.correctCount, 0, 200)),
    wrongCount: Math.round(clampNum(payload.wrongCount, 0, 200)),
    blankCount: Math.round(clampNum(payload.blankCount, 0, 200)),
    score: clampNum(payload.score, 0, 100),
    passedKkm: Boolean(payload.passedKkm),
    answerKey: clampStr(payload.answerKey || '', FIELD_LIMITS.examAnswerKey),
    summaryNote: clampStr(payload.summaryNote || '', FIELD_LIMITS.examSummaryNote),
    questionsJson: (payload.questionsJson || '[]').slice(0, FIELD_LIMITS.examQuestionsJson),
    savedAssessmentId: clampStr(payload.savedAssessmentId || '', FIELD_LIMITS.id),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'examGradings', id), {
        examTitle: clean.examTitle,
        subject: clean.subject,
        classId: clean.classId,
        className: clean.className,
        studentId: clean.studentId,
        studentName: clean.studentName,
        date: clean.date,
        kkm: clean.kkm,
        scoringMode: clean.scoringMode,
        pointsPerCorrect: clean.pointsPerCorrect,
        totalQuestions: clean.totalQuestions,
        correctCount: clean.correctCount,
        wrongCount: clean.wrongCount,
        blankCount: clean.blankCount,
        score: clean.score,
        passedKkm: clean.passedKkm,
        answerKey: clean.answerKey,
        summaryNote: clean.summaryNote,
        questionsJson: clean.questionsJson,
        savedAssessmentId: clean.savedAssessmentId,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'examGradings', id), {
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

export async function deleteExamGrading(gradingId: string): Promise<void> {
  const path = `examGradings/${gradingId}`;
  try {
    await deleteDoc(doc(db, 'examGradings', gradingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Master Kunci Jawaban Ulangan (Otomatis Dibawa) ---
export async function fetchExamAnswerKeys(uid: string): Promise<ExamAnswerKey[]> {
  const path = 'examAnswerKeys';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ExamAnswerKey, 'id'>) }))
      .sort((a, b) => a.subject.localeCompare(b.subject) || a.title.localeCompare(b.title));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveExamAnswerKey(
  uid: string,
  payload: Omit<ExamAnswerKey, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('key');
  const path = `examAnswerKeys/${id}`;

  const rawItems = Array.isArray(payload.items) ? payload.items.slice(0, 200) : [];
  const cleanItems: ExamAnswerKeyItem[] = rawItems.map((it, idx) => ({
    number: Math.round(clampNum(Number(it.number) || idx + 1, 1, 200)),
    answer: clampStr(String(it.answer || '-'), 160) || '-',
    questionType:
      it.questionType === 'isian' || it.questionType === 'uraian' ? it.questionType : 'pg',
  }));
  if (cleanItems.length === 0) {
    cleanItems.push({ number: 1, answer: '-', questionType: 'pg' });
  }

  const clean = {
    ownerId: uid,
    title: clampStr(payload.title || 'Kunci Jawaban Ulangan', FIELD_LIMITS.examTitle) || 'Kunci Jawaban Ulangan',
    subject: clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject) || DEFAULT_SUBJECTS[0],
    totalQuestions: Math.round(clampNum(payload.totalQuestions || cleanItems.length, 1, 200)),
    keyText: clampStr(payload.keyText || '1. -', FIELD_LIMITS.examAnswerKey) || '1. -',
    sourceFileName: clampStr(payload.sourceFileName || '', FIELD_LIMITS.examKeySourceFile),
    items: cleanItems,
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'examAnswerKeys', id), {
        title: clean.title,
        subject: clean.subject,
        totalQuestions: clean.totalQuestions,
        keyText: clean.keyText,
        sourceFileName: clean.sourceFileName,
        items: clean.items,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'examAnswerKeys', id), {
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

export async function deleteExamAnswerKey(keyId: string): Promise<void> {
  const path = `examAnswerKeys/${keyId}`;
  try {
    await deleteDoc(doc(db, 'examAnswerKeys', keyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
