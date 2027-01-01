import {
  doc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';

export async function deleteQueryRefsInBatches(refs: ReturnType<typeof doc>[]): Promise<void> {
  const CHUNK = 400;
  for (let i = 0; i < refs.length; i += CHUNK) {
    const batch = writeBatch(db);
    refs.slice(i, i + CHUNK).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}
