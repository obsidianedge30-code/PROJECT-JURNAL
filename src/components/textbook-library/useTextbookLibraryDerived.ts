import { useMemo, useState } from 'react';
import type { CurriculumItem, LkpdWorksheet, ModulAjar, Textbook } from '../../types/pai';

export interface UseTextbookLibraryDerivedParams {
  textbooks: Textbook[];
  curriculumItems: CurriculumItem[];
  lkpds: LkpdWorksheet[];
  modulAjars: ModulAjar[];
}

export function useTextbookLibraryDerived({
  textbooks,
  curriculumItems,
  lkpds,
  modulAjars,
}: UseTextbookLibraryDerivedParams) {
  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [filterGrade, setFilterGrade] = useState<'all' | '7' | '8' | '9'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const chaptersByBookId = useMemo(() => {
    const map = new Map<string, CurriculumItem[]>();
    curriculumItems.forEach((item) => {
      if (!item.bookId) return;
      const list = map.get(item.bookId) || [];
      list.push(item);
      map.set(item.bookId, list);
    });
    return map;
  }, [curriculumItems]);

  const lkpdsByBookId = useMemo(() => {
    const map = new Map<string, LkpdWorksheet[]>();
    lkpds.forEach((lkpd) => {
      if (!lkpd.bookId) return;
      const list = map.get(lkpd.bookId) || [];
      list.push(lkpd);
      map.set(lkpd.bookId, list);
    });
    return map;
  }, [lkpds]);

  const modulsByBookId = useMemo(() => {
    const map = new Map<string, ModulAjar[]>();
    modulAjars.forEach((mod) => {
      if (!mod.bookId) return;
      const list = map.get(mod.bookId) || [];
      list.push(mod);
      map.set(mod.bookId, list);
    });
    return map;
  }, [modulAjars]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return textbooks.filter((book) => {
      if (filterSubject !== 'all' && book.subject !== filterSubject) return false;
      if (filterGrade !== 'all' && book.gradeLevel !== filterGrade) return false;
      if (q) {
        const chaptersText = (chaptersByBookId.get(book.id) || [])
          .map((c) => `${c.kdCode || ''} ${c.topicTitle}`)
          .join(' ');
        const hay = `${book.title} ${book.authorOrPublisher || ''} ${book.summary || ''} ${book.fileName} ${chaptersText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [textbooks, filterSubject, filterGrade, searchQuery, chaptersByBookId]);

  return {
    chaptersByBookId,
    filteredBooks,
    lkpdsByBookId,
    modulsByBookId,
    filterGrade,
    filterSubject,
    searchQuery,
    setFilterGrade,
    setFilterSubject,
    setSearchQuery,
  };
}
