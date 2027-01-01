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
import { clampStr, FIELD_LIMITS, generateSafeId } from '../validation';
import { deleteQueryRefsInBatches } from './shared';
import {
  type KaldikEvent,
} from '../../types/pai';

// --- Kalender Pendidikan (Kaldik) ---
export async function fetchKaldikEvents(uid: string): Promise<KaldikEvent[]> {
  const path = 'kaldikEvents';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<KaldikEvent, 'id'>) }))
      .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveKaldikEvent(
  uid: string,
  payload: Omit<KaldikEvent, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('kld');
  const path = `kaldikEvents/${id}`;
  const startDate = payload.startDate;
  const endDate = payload.endDate >= startDate ? payload.endDate : startDate;

  try {
    if (existingId) {
      await updateDoc(doc(db, 'kaldikEvents', id), {
        academicYear: clampStr(payload.academicYear, FIELD_LIMITS.academicYear),
        semester: payload.semester,
        title: clampStr(payload.title, FIELD_LIMITS.kaldikTitle),
        startDate,
        endDate,
        category: payload.category,
        notes: clampStr(payload.notes || '', FIELD_LIMITS.kaldikNotes),
        sourceFile: clampStr(payload.sourceFile || '', FIELD_LIMITS.kaldikSourceFile),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'kaldikEvents', id), {
        ownerId: uid,
        academicYear: clampStr(payload.academicYear, FIELD_LIMITS.academicYear),
        semester: payload.semester,
        title: clampStr(payload.title, FIELD_LIMITS.kaldikTitle),
        startDate,
        endDate,
        category: payload.category,
        notes: clampStr(payload.notes || '', FIELD_LIMITS.kaldikNotes),
        sourceFile: clampStr(payload.sourceFile || '', FIELD_LIMITS.kaldikSourceFile),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveKaldikEventsBulk(
  uid: string,
  items: Omit<KaldikEvent, 'id' | 'ownerId'>[],
  replaceAcademicYear?: string
): Promise<void> {
  const path = 'kaldikEvents';
  try {
    if (replaceAcademicYear) {
      const existingSnap = await getDocs(
        query(
          collection(db, path),
          where('ownerId', '==', uid),
          where('academicYear', '==', replaceAcademicYear),
          limit(300)
        )
      );
      if (!existingSnap.empty) {
        await deleteQueryRefsInBatches(existingSnap.docs.map((d) => d.ref));
      }
    }

    const CHUNK = 400;
    const capped = items.slice(0, 250);
    for (let i = 0; i < capped.length; i += CHUNK) {
      const batch = writeBatch(db);
      capped.slice(i, i + CHUNK).forEach((item) => {
        const id = generateSafeId('kld');
        const startDate = item.startDate;
        const endDate = item.endDate >= startDate ? item.endDate : startDate;
        batch.set(doc(db, path, id), {
          ownerId: uid,
          academicYear: clampStr(item.academicYear, FIELD_LIMITS.academicYear),
          semester: item.semester,
          title: clampStr(item.title, FIELD_LIMITS.kaldikTitle),
          startDate,
          endDate,
          category: item.category,
          notes: clampStr(item.notes || '', FIELD_LIMITS.kaldikNotes),
          sourceFile: clampStr(item.sourceFile || '', FIELD_LIMITS.kaldikSourceFile),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteKaldikEvent(eventId: string): Promise<void> {
  const path = `kaldikEvents/${eventId}`;
  try {
    await deleteDoc(doc(db, 'kaldikEvents', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteKaldikEventsByYear(
  uid: string,
  academicYear: string
): Promise<void> {
  const path = 'kaldikEvents';
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where('ownerId', '==', uid),
        where('academicYear', '==', academicYear),
        limit(300)
      )
    );
    if (!snap.empty) {
      await deleteQueryRefsInBatches(snap.docs.map((d) => d.ref));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
