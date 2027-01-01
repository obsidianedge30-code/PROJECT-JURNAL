import { useEffect, useMemo, useState } from 'react';
import { deleteModulAjar } from '../../lib/firestoreService';
import type { CurriculumItem, ModulAjar, Textbook } from '../../types/pai';

export interface BooksMissingEntry {
  book: Textbook;
  totalChapters: number;
  missingChapters: CurriculumItem[];
}

interface UseModulLibraryParams {
  curriculumItems: CurriculumItem[];
  initialFilterBookId?: string;
  initialSelectedModulId?: string;
  modulAjars: ModulAjar[];
  onRefreshAll: () => Promise<void>;
  textbooks: Textbook[];
}

export function useModulLibrary({
    curriculumItems,
    initialFilterBookId,
    initialSelectedModulId,
    modulAjars,
    onRefreshAll,
    textbooks,
}: UseModulLibraryParams) {

const [filterSubject, setFilterSubject] = useState<string>('all');
const [filterGrade, setFilterGrade] = useState<'all' | '7' | '8' | '9'>('all');
const [filterSemester, setFilterSemester] = useState<'all' | 'Ganjil' | 'Genap'>('all');
const [filterBookId, setFilterBookId] = useState<string>('all');
const [searchQuery, setSearchQuery] = useState('');

const [selectedId, setSelectedId] = useState<string>('');
const [showPickerModal, setShowPickerModal] = useState(false);
const [pickerSearch, setPickerSearch] = useState('');

const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
const [deletingId, setDeletingId] = useState<string | null>(null);
const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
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
  if (initialSelectedModulId && modulAjars.some((m) => m.id === initialSelectedModulId)) {
    setSelectedId(initialSelectedModulId);
  }
}, [initialSelectedModulId, modulAjars]);

const textbookById = useMemo(() => {
  const map = new Map<string, Textbook>();
  textbooks.forEach((b) => map.set(b.id, b));
  return map;
}, [textbooks]);

const filteredModuls = useMemo(() => {
  const q = searchQuery.trim().toLowerCase();
  return modulAjars.filter((item) => {
    if (filterSubject !== 'all' && item.subject !== filterSubject) return false;
    if (filterGrade !== 'all' && item.gradeLevel !== filterGrade) return false;
    if (filterSemester !== 'all' && item.semester !== filterSemester) return false;
    if (filterBookId !== 'all' && item.bookId !== filterBookId) return false;
    if (q) {
      const hay = `${item.moduleTitle} ${item.topicTitle} ${item.kdCode || ''} ${item.tujuanPembelajaran} ${item.kegiatanPembelajaran}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}, [modulAjars, filterSubject, filterGrade, filterSemester, filterBookId, searchQuery]);

useEffect(() => {
  if (filteredModuls.length === 0) {
    setSelectedId('');
    return;
  }
  if (!filteredModuls.some((m) => m.id === selectedId)) {
    setSelectedId(filteredModuls[0].id);
  }
}, [filteredModuls, selectedId]);

const activeModul = useMemo(
  () => filteredModuls.find((m) => m.id === selectedId) || filteredModuls[0] || null,
  [filteredModuls, selectedId]
);

const booksMissingModuls: BooksMissingEntry[] = useMemo(() => {
  return textbooks
    .map((book) => {
      const bookChapters = curriculumItems.filter((c) => c.bookId === book.id);
      const existingForBook = modulAjars.filter((m) => m.bookId === book.id);
      const missingChapters = bookChapters.filter(
        (ch) => !existingForBook.some((m) => m.curriculumItemId === ch.id || m.topicTitle === ch.topicTitle)
      );
      return { book, totalChapters: bookChapters.length, missingChapters };
    })
    .filter((entry) => entry.missingChapters.length > 0);
}, [textbooks, curriculumItems, modulAjars]);

const handleDelete = async (modulId: string) => {
  if (deletingId) return;
  setDeletingId(modulId);
  setFeedback(null);
  try {
    await deleteModulAjar(modulId);
    setConfirmDeleteId(null);
    await onRefreshAll();
    setFeedback({ type: 'success', message: 'Modul Ajar berhasil dihapus.' });
  } catch (err) {
    setFeedback({
      type: 'error',
      message: err instanceof Error ? err.message : 'Gagal menghapus Modul Ajar.',
    });
  } finally {
    setDeletingId(null);
  }
};

const filteredPickerChapters = useMemo(() => {
  const q = pickerSearch.trim().toLowerCase();
  return curriculumItems.filter((item) => {
    if (!q) return true;
    return `${item.kdCode || ''} ${item.topicTitle} ${item.subject} ${item.competencyBasic}`
      .toLowerCase()
      .includes(q);
  });
}, [curriculumItems, pickerSearch]);

return {
    activeModul,
    booksMissingModuls,
    confirmDeleteId,
    deletingId,
    feedback,
    filterBookId,
    filterGrade,
    filterSemester,
    filterSubject,
    filteredModuls,
    filteredPickerChapters,
    handleDelete,
    pickerSearch,
    searchQuery,
    selectedId,
    setConfirmDeleteId,
    setFeedback,
    setFilterBookId,
    setFilterGrade,
    setFilterSemester,
    setFilterSubject,
    setPickerSearch,
    setSearchQuery,
    setSelectedId,
    setShowPickerModal,
    showPickerModal,
    textbookById,
  };
}
