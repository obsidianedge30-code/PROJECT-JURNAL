import { useMemo, useState } from 'react';
import { compareCurriculumOrder } from '../../lib/curriculumHelpers';
import type { CurriculumItem } from '../../types/pai';

interface UseCurriculumFiltersParams {
  curriculumItems: CurriculumItem[];
  subjects: string[];
}

export function useCurriculumFilters(params: UseCurriculumFiltersParams) {
  const { curriculumItems, subjects } = params;
const [filterSubject, setFilterSubject] = useState<string>('all');
const [filterGrade, setFilterGrade] = useState<'all' | '7' | '8' | '9'>('all');
const [filterSemester, setFilterSemester] = useState<'all' | 'Ganjil' | 'Genap'>('all');
const [searchQuery, setSearchQuery] = useState('');
const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
const filteredItems = useMemo(() => {
  const q = searchQuery.trim().toLowerCase();
  return curriculumItems
    .filter((item) => {
      const itemSubj = item.subject || subjects[0];
      if (filterSubject !== 'all' && itemSubj !== filterSubject) return false;
      if (filterGrade !== 'all' && item.gradeLevel !== filterGrade) return false;
      if (filterSemester !== 'all' && item.semester !== filterSemester) return false;
      if (q) {
        const hay = `${item.kdCode || ''} ${item.topicTitle} ${item.competencyBasic} ${item.indicators} ${item.subMaterials || ''} ${item.elementPai}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort(compareCurriculumOrder);
}, [curriculumItems, filterSubject, filterGrade, filterSemester, searchQuery, subjects]);

const totalJp = useMemo(() => {
  return filteredItems.reduce((sum, item) => sum + (item.allocationJp || 0), 0);
}, [filteredItems]);

  return {
    filterSubject,
    setFilterSubject,
    filterGrade,
    setFilterGrade,
    filterSemester,
    setFilterSemester,
    searchQuery,
    setSearchQuery,
    viewMode,
    setViewMode,
    filteredItems,
    totalJp,
  };
}
