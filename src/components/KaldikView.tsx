import { KaldikCalendarViews } from './kaldik/KaldikCalendarViews';
import { KaldikEventForm } from './kaldik/KaldikEventForm';
import { KaldikHeader } from './kaldik/KaldikHeader';
import { KaldikPreviewEditor } from './kaldik/KaldikPreviewEditor';
import { KaldikSelectedDay } from './kaldik/KaldikSelectedDay';
import { KaldikSummaryBar } from './kaldik/KaldikSummaryBar';
import { KaldikUploadPanel } from './kaldik/KaldikUploadPanel';
import { type KaldikEvent, type TeacherProfile } from '../types/pai';

interface KaldikViewProps {
  uid: string;
  profile: TeacherProfile | null;
  kaldikEvents: KaldikEvent[];
  onRefreshAll: () => Promise<void>;
}


import { useKaldikWorkspace } from './kaldik/useKaldikWorkspace';

export function KaldikView({
  uid,
  profile,
  kaldikEvents,
  onRefreshAll,
}: KaldikViewProps) {
  const ws = useKaldikWorkspace({ uid, profile, kaldikEvents, onRefreshAll });
  const {
    availableYears,
    yearEvents,
    filteredEvents,
    eventsByDate,
    academicMonths,
    monthStatsMap,
    totalStats,
    selectedDateEvents,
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
  } = ws;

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
