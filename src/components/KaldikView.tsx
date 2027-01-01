import { useRef, useState } from 'react';
import { KaldikCalendarViews } from './kaldik/KaldikCalendarViews';
import { KaldikEventForm } from './kaldik/KaldikEventForm';
import { KaldikHeader } from './kaldik/KaldikHeader';
import { KaldikPreviewEditor } from './kaldik/KaldikPreviewEditor';
import { KaldikSelectedDay } from './kaldik/KaldikSelectedDay';
import { KaldikSummaryBar } from './kaldik/KaldikSummaryBar';
import { KaldikUploadPanel } from './kaldik/KaldikUploadPanel';
import { useKaldikEventActions } from './kaldik/useKaldikEventActions';
import { useKaldikEventForm } from './kaldik/useKaldikEventForm';
import { useKaldikImport } from './kaldik/useKaldikImport';
import { type KaldikEvent, type TeacherProfile } from '../types/pai';

interface KaldikViewProps {
  uid: string;
  profile: TeacherProfile | null;
  kaldikEvents: KaldikEvent[];
  onRefreshAll: () => Promise<void>;
}


import { useKaldikDerived } from './kaldik/useKaldikDerived';

export function KaldikView({
  uid,
  profile,
  kaldikEvents,
  onRefreshAll,
}: KaldikViewProps) {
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

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <KaldikHeader
        availableYears={availableYears}
        handleExportCsv={handleExportCsv}
        openNewForm={openNewForm}
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        yearEvents={yearEvents}
      />

      {/* Upload & Auto-Read Panel */}
      <KaldikUploadPanel
        dragActive={dragActive}
        feedback={feedback}
        fileInputRef={fileInputRef}
        handleFileSelected={handleFileSelected}
        parseError={parseError}
        parsingFile={parsingFile}
        parsingFileName={parsingFileName}
        setDragActive={setDragActive}
        setFeedback={setFeedback}
      />

      {/* Editable Preview of Extracted Kaldik Events */}
      {preview && (
        <KaldikPreviewEditor
          handleSaveParsedPreview={handleSaveParsedPreview}
          preview={preview}
          replaceExistingOnSave={replaceExistingOnSave}
          savingBulk={savingBulk}
          setPreview={setPreview}
          setReplaceExistingOnSave={setReplaceExistingOnSave}
        />
      )}

      {/* Manual Add/Edit Form */}
      {showForm && (
        <KaldikEventForm
          editing={editing}
          formAcademicYear={formAcademicYear}
          formCategory={formCategory}
          formEndDate={formEndDate}
          formNotes={formNotes}
          formSemester={formSemester}
          formStartDate={formStartDate}
          formTitle={formTitle}
          handleSaveSingle={handleSaveSingle}
          savingSingle={savingSingle}
          setFormAcademicYear={setFormAcademicYear}
          setFormCategory={setFormCategory}
          setFormEndDate={setFormEndDate}
          setFormNotes={setFormNotes}
          setFormSemester={setFormSemester}
          setFormStartDate={setFormStartDate}
          setFormTitle={setFormTitle}
          setShowForm={setShowForm}
        />
      )}

      {/* Summary KPI & Controls Strip */}
      <KaldikSummaryBar
        categoryFilter={categoryFilter}
        clearingYear={clearingYear}
        confirmClearYear={confirmClearYear}
        filteredEvents={filteredEvents}
        handleClearYear={handleClearYear}
        profile={profile}
        selectedYear={selectedYear}
        semesterFilter={semesterFilter}
        setCategoryFilter={setCategoryFilter}
        setConfirmClearYear={setConfirmClearYear}
        setSemesterFilter={setSemesterFilter}
        setViewMode={setViewMode}
        setWorkWeekMode={setWorkWeekMode}
        totalStats={totalStats}
        viewMode={viewMode}
        workWeekMode={workWeekMode}
        yearEvents={yearEvents}
      />

      {/* Selected Day Detail Bar (when user clicks a date cell) */}
      {selectedDate && viewMode === 'kalendar' && (
        <KaldikSelectedDay
          deletingId={deletingId}
          handleDeleteSingle={handleDeleteSingle}
          openEditForm={openEditForm}
          openNewForm={openNewForm}
          selectedDate={selectedDate}
          selectedDateEvents={selectedDateEvents}
          setSelectedDate={setSelectedDate}
        />
      )}

      <KaldikCalendarViews
        academicMonths={academicMonths}
        deletingId={deletingId}
        eventsByDate={eventsByDate}
        filteredEvents={filteredEvents}
        handleDeleteSingle={handleDeleteSingle}
        monthStatsMap={monthStatsMap}
        openEditForm={openEditForm}
        searchQuery={searchQuery}
        selectedDate={selectedDate}
        selectedYear={selectedYear}
        setSearchQuery={setSearchQuery}
        setSelectedDate={setSelectedDate}
        viewMode={viewMode}
        workWeekMode={workWeekMode}
      />
    </div>
  );
}
