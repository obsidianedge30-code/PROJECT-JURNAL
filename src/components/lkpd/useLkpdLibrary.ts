import { useEffect, useMemo, useState } from 'react';
import { deleteLkpd } from '../../lib/firestoreService';
import type { LkpdWorksheet, Textbook } from '../../types/pai';

export type LkpdFeedback = { type: 'success' | 'error'; message: string } | null;

interface UseLkpdLibraryParams {
  initialFilterBookId?: string;
  initialSelectedLkpdId?: string;
  lkpds: LkpdWorksheet[];
  onRefreshAll: () => Promise<void>;
  textbooks: Textbook[];
}

export function useLkpdLibrary({
  initialFilterBookId,
  initialSelectedLkpdId,
  lkpds,
  onRefreshAll,
  textbooks,
}: UseLkpdLibraryParams) {

const [filterSubject, setFilterSubject] = useState<string>('all');
const [filterGrade, setFilterGrade] = useState<'all' | '7' | '8' | '9'>('all');
const [filterSemester, setFilterSemester] = useState<'all' | 'Ganjil' | 'Genap'>('all');
const [filterBookId, setFilterBookId] = useState<string>('all');
const [searchQuery, setSearchQuery] = useState('');

const [selectedId, setSelectedId] = useState<string>('');
const [includeRubricInPrint, setIncludeRubricInPrint] = useState(false);

const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
const [deletingId, setDeletingId] = useState<string | null>(null);
const [feedback, setFeedback] = useState<LkpdFeedback>(
  null
);

useEffect(() => {
  if (initialFilterBookId) {
    setFilterBookId(initialFilterBookId);
    setFilterSubject('all');
    setFilterGrade('all');
    setFilterSemester('all');
  }
}, [initialFilterBookId]);

useEffect(() => {
  if (initialSelectedLkpdId && lkpds.some((l) => l.id === initialSelectedLkpdId)) {
    setSelectedId(initialSelectedLkpdId);
  }
}, [initialSelectedLkpdId, lkpds]);

const textbookById = useMemo(() => {
  const map = new Map<string, Textbook>();
  textbooks.forEach((b) => map.set(b.id, b));
  return map;
}, [textbooks]);

const filteredLkpds = useMemo(() => {
  const q = searchQuery.trim().toLowerCase();
  return lkpds.filter((item) => {
    if (filterSubject !== 'all' && item.subject !== filterSubject) return false;
    if (filterGrade !== 'all' && item.gradeLevel !== filterGrade) return false;
    if (filterSemester !== 'all' && item.semester !== filterSemester) return false;
    if (filterBookId !== 'all' && item.bookId !== filterBookId) return false;
    if (q) {
      const hay = `${item.lkpdTitle} ${item.topicTitle} ${item.kdCode || ''} ${item.competencyBasic} ${item.activitiesAndQuestions}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}, [lkpds, filterSubject, filterGrade, filterSemester, filterBookId, searchQuery]);

useEffect(() => {
  if (filteredLkpds.length === 0) {
    setSelectedId('');
    return;
  }
  if (!filteredLkpds.some((l) => l.id === selectedId)) {
    setSelectedId(filteredLkpds[0].id);
  }
}, [filteredLkpds, selectedId]);

const activeLkpd = useMemo(
  () => filteredLkpds.find((l) => l.id === selectedId) || filteredLkpds[0] || null,
  [filteredLkpds, selectedId]
);

const handleDelete = async (id: string) => {
  setDeletingId(id);
  setFeedback(null);
  try {
    await deleteLkpd(id);
    setConfirmDeleteId(null);
    await onRefreshAll();
    setFeedback({ type: 'success', message: 'LKPD berhasil dihapus.' });
  } catch (err) {
    setFeedback({
      type: 'error',
      message: err instanceof Error ? err.message : 'Gagal menghapus LKPD.',
    });
  } finally {
    setDeletingId(null);
  }
};

return {
    activeLkpd,
    confirmDeleteId,
    deletingId,
    feedback,
    filterBookId,
    filterGrade,
    filterSemester,
    filterSubject,
    filteredLkpds,
    handleDelete,
    includeRubricInPrint,
    searchQuery,
    selectedId,
    setConfirmDeleteId,
    setFeedback,
    setFilterBookId,
    setFilterGrade,
    setFilterSemester,
    setFilterSubject,
    setIncludeRubricInPrint,
    setSearchQuery,
    setSelectedId,
    textbookById,
  };
}
