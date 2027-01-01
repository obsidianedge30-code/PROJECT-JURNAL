import type { Dispatch, SetStateAction } from 'react';
import { buildStarterBank } from './starterBank';
import { deleteCurriculumItem, saveCurriculumItemsBulk } from '../../lib/firestoreService';

interface UseCurriculumItemActionsParams {
  uid: string;
  subjects: string[];
  onRefreshAll: () => Promise<void>;
  deletingId: string | null;
  setSeeding: Dispatch<SetStateAction<boolean>>;
  setDeletingId: Dispatch<SetStateAction<string | null>>;
  setFeedback: Dispatch<SetStateAction<string | null>>;
}

export function useCurriculumItemActions(params: UseCurriculumItemActionsParams) {
  const { uid, subjects, onRefreshAll, deletingId, setSeeding, setDeletingId, setFeedback } = params;
const handleSeedExamples = async () => {
  setSeeding(true);
  setFeedback(null);
  try {
    const starter = buildStarterBank(subjects);
    await saveCurriculumItemsBulk(uid, starter);
    await onRefreshAll();
    setFeedback(`${starter.length} contoh perangkat Materi, KD & IPK berhasil dimuat.`);
  } finally {
    setSeeding(false);
  }
};

const handleDelete = async (id: string) => {
  if (deletingId) return;
  setDeletingId(id);
  try {
    await deleteCurriculumItem(id);
    await onRefreshAll();
  } finally {
    setDeletingId(null);
  }
};

  return {
    handleSeedExamples,
    handleDelete,
  };
}
