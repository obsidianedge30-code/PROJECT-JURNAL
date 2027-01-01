import { useMemo, useRef, useState } from 'react';
import { CATEGORY_PRIORITY, INDONESIAN_MONTHS, parseAcademicYears, toIsoDate } from './kaldik/kaldikHelpers';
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


export function KaldikView({
  uid,
  profile,
  kaldikEvents,
  onRefreshAll,
}: KaldikViewProps) {
  const defaultYear = profile?.academicYear || '2026/2027';

  const availableYears = useMemo(() => {
    const set = new Set<string>([defaultYear]);
    kaldikEvents.forEach((ev) => {
      if (ev.academicYear) set.add(ev.academicYear);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [defaultYear, kaldikEvents]);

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

  const yearEvents = useMemo(() => {
    return kaldikEvents.filter((ev) => ev.academicYear === selectedYear);
  }, [kaldikEvents, selectedYear]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return yearEvents.filter((ev) => {
      if (semesterFilter !== 'all' && ev.semester !== semesterFilter) return false;
      if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
      if (q) {
        const hay = `${ev.title} ${ev.notes || ''} ${ev.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [yearEvents, semesterFilter, categoryFilter, searchQuery]);

  // Expand events into per-date lookup map for O(1) calendar cell rendering
  const eventsByDate = useMemo(() => {
    const map = new Map<string, KaldikEvent[]>();
    filteredEvents.forEach((ev) => {
      const [sy, sm, sd] = ev.startDate.split('-').map(Number);
      const [ey, em, ed] = (ev.endDate || ev.startDate).split('-').map(Number);
      if (!sy || !sm || !sd || !ey || !em || !ed) return;

      const cur = new Date(Date.UTC(sy, sm - 1, sd));
      const end = new Date(Date.UTC(ey, em - 1, ed));
      let guard = 0;
      while (cur <= end && guard < 370) {
        guard += 1;
        const iso = `${cur.getUTCFullYear()}-${String(cur.getUTCMonth() + 1).padStart(2, '0')}-${String(cur.getUTCDate()).padStart(2, '0')}`;
        const list = map.get(iso) || [];
        list.push(ev);
        map.set(iso, list);
        cur.setUTCDate(cur.getUTCDate() + 1);
      }
    });

    map.forEach((list) => {
      list.sort((a, b) => CATEGORY_PRIORITY[b.category] - CATEGORY_PRIORITY[a.category]);
    });
    return map;
  }, [filteredEvents]);

  // 12 academic months (July..Dec of startYear, Jan..June of endYear)
  const academicMonths = useMemo(() => {
    const { startYear, endYear } = parseAcademicYears(selectedYear);
    const list: { year: number; monthIndex: number; semester: 'Ganjil' | 'Genap'; label: string }[] = [];
    for (let m = 6; m <= 11; m += 1) {
      list.push({
        year: startYear,
        monthIndex: m,
        semester: 'Ganjil',
        label: `${INDONESIAN_MONTHS[m]} ${startYear}`,
      });
    }
    for (let m = 0; m <= 5; m += 1) {
      list.push({
        year: endYear,
        monthIndex: m,
        semester: 'Genap',
        label: `${INDONESIAN_MONTHS[m]} ${endYear}`,
      });
    }
    return list.filter((item) => semesterFilter === 'all' || item.semester === semesterFilter);
  }, [selectedYear, semesterFilter]);

  // Monthly & total effective day stats
  const monthStatsMap = useMemo(() => {
    const stats = new Map<string, { effectiveDays: number; holidayDays: number; examDays: number; eventCount: number }>();

    academicMonths.forEach(({ year, monthIndex }) => {
      const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
      let effectiveDays = 0;
      let holidayDays = 0;
      let examDays = 0;
      const monthEventIds = new Set<string>();

      for (let day = 1; day <= daysInMonth; day += 1) {
        const dow = new Date(year, monthIndex, day).getDay();
        const iso = toIsoDate(year, monthIndex, day);
        const dayEvs = eventsByDate.get(iso) || [];
        dayEvs.forEach((ev) => monthEventIds.add(ev.id));

        const isWeekend = dow === 0 || (workWeekMode === 5 && dow === 6);
        const isHoliday = dayEvs.some(
          (ev) => ev.category === 'Hari Libur' || ev.category === 'Libur Semester'
        );
        const isExam = dayEvs.some((ev) => ev.category === 'Ujian / Asesmen');

        if (isExam && !isWeekend && !isHoliday) {
          examDays += 1;
        }
        if (isHoliday) {
          if (!isWeekend) holidayDays += 1;
        } else if (!isWeekend) {
          effectiveDays += 1;
        }
      }

      stats.set(`${year}-${monthIndex}`, {
        effectiveDays,
        holidayDays,
        examDays,
        eventCount: monthEventIds.size,
      });
    });

    return stats;
  }, [academicMonths, eventsByDate, workWeekMode]);

  const totalStats = useMemo(() => {
    let effective = 0;
    let holidays = 0;
    let exams = 0;
    monthStatsMap.forEach((v) => {
      effective += v.effectiveDays;
      holidays += v.holidayDays;
      exams += v.examDays;
    });
    return {
      effective,
      holidays,
      exams,
      weeks: (effective / workWeekMode).toFixed(1),
    };
  }, [monthStatsMap, workWeekMode]);

  const selectedDateEvents = useMemo(() => {
    if (!selectedDate) return [];
    return eventsByDate.get(selectedDate) || [];
  }, [selectedDate, eventsByDate]);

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
