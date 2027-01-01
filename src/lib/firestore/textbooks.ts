import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { clampNum, clampStr, FIELD_LIMITS } from '../validation';
import { deleteQueryRefsInBatches } from './shared';
import {
  DEFAULT_SUBJECTS,
  type Textbook,
} from '../../types/pai';

// --- Buku Ajar PDF ---
export async function fetchTextbooks(uid: string): Promise<Textbook[]> {
  const path = 'textbooks';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Textbook, 'id'>) }))
      .sort(
        (a, b) =>
          a.gradeLevel.localeCompare(b.gradeLevel) ||
          a.subject.localeCompare(b.subject) ||
          a.title.localeCompare(b.title)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTextbook(
  uid: string,
  bookId: string,
  payload: Omit<Textbook, 'id' | 'ownerId'>
): Promise<void> {
  const path = `textbooks/${bookId}`;
  try {
    await setDoc(doc(db, 'textbooks', bookId), {
      ownerId: uid,
      title: clampStr(payload.title, FIELD_LIMITS.bookTitle),
      fileName: clampStr(payload.fileName, FIELD_LIMITS.kaldikSourceFile),
      subject: clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject),
      gradeLevel: payload.gradeLevel,
      authorOrPublisher: clampStr(payload.authorOrPublisher || '', FIELD_LIMITS.bookAuthor),
      summary: clampStr(payload.summary || '', FIELD_LIMITS.bookSummary),
      chapterCount: Math.round(clampNum(payload.chapterCount, 0, 100)),
      fileSizeBytes: Math.round(clampNum(payload.fileSizeBytes, 1, 50000000)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTextbookAndChapters(uid: string, bookId: string): Promise<void> {
  const path = `textbooks/${bookId}`;
  try {
    const [chaptersSnap, lkpdsSnap, modulsSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'curriculumItems'),
          where('ownerId', '==', uid),
          where('bookId', '==', bookId),
          limit(250)
        )
      ),
      getDocs(
        query(
          collection(db, 'lkpds'),
          where('ownerId', '==', uid),
          where('bookId', '==', bookId),
          limit(250)
        )
      ),
      getDocs(
        query(
          collection(db, 'modulAjars'),
          where('ownerId', '==', uid),
          where('bookId', '==', bookId),
          limit(250)
        )
      ),
    ]);
    const refs = [
      ...chaptersSnap.docs.map((d) => d.ref),
      ...lkpdsSnap.docs.map((d) => d.ref),
      ...modulsSnap.docs.map((d) => d.ref),
      doc(db, 'textbooks', bookId),
    ];
    await deleteQueryRefsInBatches(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
