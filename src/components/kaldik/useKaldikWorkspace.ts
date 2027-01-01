import { useRef, useState } from 'react';
import type { KaldikEvent, TeacherProfile } from '../../types/pai';
import { useKaldikDerived } from './useKaldikDerived';
import { useKaldikEventActions } from './useKaldikEventActions';
import { useKaldikEventForm } from './useKaldikEventForm';
import { useKaldikImport } from './useKaldikImport';

interface UseKaldikWorkspaceParams {
  uid: string;
  profile: TeacherProfile | null;
  kaldikEvents: KaldikEvent[];
  onRefreshAll: () => Promise<void>;
}

export function useKaldikWorkspace({ uid, profile, kaldikEvents, onRefreshAll }: UseKaldikWorkspaceParams) {
  const defaultYear = profile?.academicYear || '2026/2027';


  const [selectedYear, setSelectedYear] = useState<string>(defaultYear);
  const [viewMode, setViewMode] = useState<'kalendar' | 'daftar'>('kalendar');
  const [semesterFilter, setSemesterFilter] = useState<'all' | 'Ganjil' | 'Genap'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [workWeekMode, setWorkWeekMode] = useState<5 | 6>(5);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState<string>('');

  // Upload & Parse State
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Manual Form State

  // Delete locks & confirm

  const {
    availableYears, yearEvents, filteredEvents, eventsByDate, academicMonths,
    monthStatsMap, totalStats, selectedDateEvents,
  } = useKaldikDerived({
    kaldikEvents, defaultYear, selectedYear, semesterFilter, categoryFilter,
    searchQuery, selectedDate, workWeekMode,
  });

  const {
    dragActive,
    feedback,
    handleFileSelected,
    handleSaveParsedPreview,
    parseError,
    parsingFile,
    parsingFileName,
    preview,
    replaceExistingOnSave,
    savingBulk,
    setDragActive,
    setFeedback,
    setPreview,
    setReplaceExistingOnSave,
  } = useKaldikImport({ fileInputRef, onRefreshAll, selectedYear, setSelectedYear, uid });

  const {
    editing,
    formAcademicYear,
    formCategory,
    formEndDate,
    formNotes,
    formSemester,
    formStartDate,
    formTitle,
    handleSaveSingle,
    openEditForm,
    openNewForm,
    savingSingle,
    setFormAcademicYear,
    setFormCategory,
    setFormEndDate,
    setFormNotes,
    setFormSemester,
    setFormStartDate,
    setFormTitle,
    setShowForm,
    showForm,
  } = useKaldikEventForm({ defaultYear, onRefreshAll, selectedYear, setFeedback, uid });

  const {
    clearingYear,
    confirmClearYear,
    deletingId,
    handleClearYear,
    handleDeleteSingle,
    handleExportCsv,
    setConfirmClearYear,
  } = useKaldikEventActions({ filteredEvents, onRefreshAll, selectedYear, setFeedback, uid });

  return {
    selectedYear,
    setSelectedYear,
    viewMode,
    setViewMode,
    semesterFilter,
    setSemesterFilter,
    categoryFilter,
    setCategoryFilter,
    workWeekMode,
    setWorkWeekMode,
    searchQuery,
    setSearchQuery,
    selectedDate,
    setSelectedDate,
    fileInputRef,
    dragActive,
    feedback,
    handleFileSelected,
    handleSaveParsedPreview,
    parseError,
    parsingFile,
    parsingFileName,
    preview,
    replaceExistingOnSave,
    savingBulk,
    setDragActive,
    setFeedback,
    setPreview,
    setReplaceExistingOnSave,
    editing,
    formAcademicYear,
    formCategory,
    formEndDate,
    formNotes,
    formSemester,
    formStartDate,
    formTitle,
    handleSaveSingle,
    openEditForm,
    openNewForm,
    savingSingle,
    setFormAcademicYear,
    setFormCategory,
    setFormEndDate,
    setFormNotes,
    setFormSemester,
    setFormStartDate,
    setFormTitle,
    setShowForm,
    showForm,
    clearingYear,
    confirmClearYear,
    deletingId,
    handleClearYear,
    handleDeleteSingle,
    handleExportCsv,
    setConfirmClearYear,
    availableYears,
    yearEvents,
    filteredEvents,
    eventsByDate,
    academicMonths,
    monthStatsMap,
    totalStats,
    selectedDateEvents,
  };
}
