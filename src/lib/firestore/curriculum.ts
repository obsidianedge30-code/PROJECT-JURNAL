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
import { compareCurriculumOrder } from '../curriculumHelpers';
import { clampNum, clampStr, FIELD_LIMITS, generateSafeId } from '../validation';
import {
  DEFAULT_SUBJECTS,
  type CurriculumItem,
} from '../../types/pai';

// --- Bank Materi, KD & IPK ---
export async function fetchCurriculumItems(uid: string): Promise<CurriculumItem[]> {
  const path = 'curriculumItems';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CurriculumItem, 'id'>) }))
      .sort(compareCurriculumOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCurriculumItem(
  uid: string,
  payload: Omit<CurriculumItem, 'id' | 'ownerId'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('kur');
  const path = `curriculumItems/${id}`;
  const subjectVal = clampStr(payload.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject);
  const allocationJp = Math.round(clampNum(payload.allocationJp, 1, 60));

  try {
    if (existingId) {
      await updateDoc(doc(db, 'curriculumItems', id), {
        subject: subjectVal,
        gradeLevel: payload.gradeLevel,
        semester: payload.semester,
        elementPai: payload.elementPai,
        kdCode: clampStr(payload.kdCode || '', FIELD_LIMITS.kdCode),
        topicTitle: clampStr(payload.topicTitle, FIELD_LIMITS.topicTitle),
        competencyBasic: clampStr(payload.competencyBasic, FIELD_LIMITS.competencyBasic),
        indicators: clampStr(payload.indicators, FIELD_LIMITS.indicators),
        subMaterials: clampStr(payload.subMaterials || '', FIELD_LIMITS.subMaterials),
        allocationJp,
        bookId: clampStr(payload.bookId || '', FIELD_LIMITS.id),
        pageRange: clampStr(payload.pageRange || '', FIELD_LIMITS.pageRange),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'curriculumItems', id), {
        ownerId: uid,
        subject: subjectVal,
        gradeLevel: payload.gradeLevel,
        semester: payload.semester,
        elementPai: payload.elementPai,
        kdCode: clampStr(payload.kdCode || '', FIELD_LIMITS.kdCode),
        topicTitle: clampStr(payload.topicTitle, FIELD_LIMITS.topicTitle),
        competencyBasic: clampStr(payload.competencyBasic, FIELD_LIMITS.competencyBasic),
        indicators: clampStr(payload.indicators, FIELD_LIMITS.indicators),
        subMaterials: clampStr(payload.subMaterials || '', FIELD_LIMITS.subMaterials),
        allocationJp,
        bookId: clampStr(payload.bookId || '', FIELD_LIMITS.id),
        pageRange: clampStr(payload.pageRange || '', FIELD_LIMITS.pageRange),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveCurriculumItemsBulk(
  uid: string,
  items: Omit<CurriculumItem, 'id' | 'ownerId'>[]
): Promise<string[]> {
  if (items.length === 0) return [];
  const path = 'curriculumItems';
  const createdIds: string[] = [];
  try {
    const CHUNK = 50;
    const capped = items.slice(0, 100);
    for (let i = 0; i < capped.length; i += CHUNK) {
      const batch = writeBatch(db);
      capped.slice(i, i + CHUNK).forEach((item) => {
        const id = generateSafeId('kur');
        createdIds.push(id);
        batch.set(doc(db, path, id), {
          ownerId: uid,
          subject: clampStr(item.subject || DEFAULT_SUBJECTS[0], FIELD_LIMITS.subject),
          gradeLevel: item.gradeLevel,
          semester: item.semester,
          elementPai: item.elementPai,
          kdCode: clampStr(item.kdCode || '', FIELD_LIMITS.kdCode),
          topicTitle: clampStr(item.topicTitle, FIELD_LIMITS.topicTitle),
          competencyBasic: clampStr(item.competencyBasic, FIELD_LIMITS.competencyBasic),
          indicators: clampStr(item.indicators, FIELD_LIMITS.indicators),
          subMaterials: clampStr(item.subMaterials || '', FIELD_LIMITS.subMaterials),
          allocationJp: Math.round(clampNum(item.allocationJp, 1, 60)),
          bookId: clampStr(item.bookId || '', FIELD_LIMITS.id),
          pageRange: clampStr(item.pageRange || '', FIELD_LIMITS.pageRange),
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

export async function deleteCurriculumItem(itemId: string): Promise<void> {
  const path = `curriculumItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'curriculumItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
