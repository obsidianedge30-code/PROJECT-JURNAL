import { useMemo, useRef, useState } from 'react';
import { auth } from '../lib/firebase';
import {
  deleteKaldikEvent,
  deleteKaldikEventsByYear,
  saveKaldikEvent,
  saveKaldikEventsBulk,
} from '../lib/firestoreService';
import {
  CATEGORY_PRIORITY,
  INDONESIAN_MONTHS,
  csvCell,
  fileToBase64,
  parseAcademicYears,
  toIsoDate,
  type ParsedPreviewState,
} from './kaldik/kaldikHelpers';
import { KaldikCalendarViews } from './kaldik/KaldikCalendarViews';
import { KaldikEventForm } from './kaldik/KaldikEventForm';
import { KaldikHeader } from './kaldik/KaldikHeader';
import { KaldikPreviewEditor } from './kaldik/KaldikPreviewEditor';
import { KaldikSelectedDay } from './kaldik/KaldikSelectedDay';
import { KaldikSummaryBar } from './kaldik/KaldikSummaryBar';
import { KaldikUploadPanel } from './kaldik/KaldikUploadPanel';
import { extractPdfMetadataAndText } from '../lib/pdfClient';
import {
  type KaldikCategory,
  type KaldikEvent,
  type TeacherProfile,
} from '../types/pai';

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
  const [dragActive, setDragActive] = useState(false);
  const [parsingFile, setParsingFile] = useState(false);
  const [parsingFileName, setParsingFileName] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ParsedPreviewState | null>(null);
  const [replaceExistingOnSave, setReplaceExistingOnSave] = useState(true);
  const [savingBulk, setSavingBulk] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Manual Form State
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<KaldikEvent | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formCategory, setFormCategory] = useState<KaldikCategory>('Kegiatan Sekolah');
  const [formSemester, setFormSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [formAcademicYear, setFormAcademicYear] = useState(defaultYear);
  const [formNotes, setFormNotes] = useState('');
  const [savingSingle, setSavingSingle] = useState(false);

  // Delete locks & confirm
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmClearYear, setConfirmClearYear] = useState(false);
  const [clearingYear, setClearingYear] = useState(false);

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

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setParseError(null);
    setFeedback(null);

    if (file.size > 18 * 1024 * 1024) {
      setParseError('Ukuran file maksimal 18 MB.');
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      setParseError('Sesi masuk tidak ditemukan. Silakan muat ulang halaman.');
      return;
    }

    setParsingFile(true);
    setParsingFileName(file.name);
    try {
      let extractedTextFallback = '';
      let extractedPageImages: Array<{ pageNum: number; base64Jpeg: string }> = [];
      const isPdfFile =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (isPdfFile) {
        const pdfMeta = await extractPdfMetadataAndText(file, 100000, 14);
        extractedTextFallback = pdfMeta.extractedText;
        extractedPageImages = pdfMeta.pageImages;
      }

      const token = await currentUser.getIdToken();
      const dataBase64 = await fileToBase64(file);

      const response = await fetch('/api/kaldik/parse', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || '',
          dataBase64,
          academicYearHint: selectedYear,
          extractedTextFallback,
          extractedPageImages,
        }),
      });

      const rawText = await response.text();
      let payload: {
        error?: string;
        academicYear?: string;
        sourceTitle?: string;
        summary?: string;
        events?: Array<{
          title: string;
          startDate: string;
          endDate: string;
          category: KaldikCategory;
          semester: 'Ganjil' | 'Genap';
          notes?: string;
        }>;
      } = {};
      try {
        payload = rawText ? (JSON.parse(rawText) as typeof payload) : {};
      } catch {
        throw new Error(
          response.status === 504
            ? 'Waktu pembacaan file Kaldik habis. Coba unggah ulang atau gunakan gambar/PDF yang lebih ringkas.'
            : 'Respons server pembaca Kaldik tidak dapat dibaca.'
        );
      }

      if (!response.ok) {
        throw new Error(payload.error || 'Gagal membaca dokumen Kaldik.');
      }

      const rawEvents = payload.events || [];
      setPreview({
        academicYear: payload.academicYear || selectedYear,
        sourceTitle: payload.sourceTitle || file.name,
        summary: payload.summary || '',
        fileName: file.name,
        events: rawEvents.map((ev, idx) => ({
          localId: `${Date.now()}_${idx}`,
          title: ev.title,
          startDate: ev.startDate,
          endDate: ev.endDate || ev.startDate,
          category: ev.category,
          semester: ev.semester,
          notes: ev.notes || '',
        })),
      });
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'Terjadi kendala saat membaca file kalender pendidikan.'
      );
    } finally {
      setParsingFile(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSaveParsedPreview = async () => {
    if (!preview || preview.events.length === 0) return;
    setSavingBulk(true);
    setParseError(null);
    setFeedback(null);
    try {
      const targetYear = preview.academicYear.trim() || selectedYear;
      const itemsToSave = preview.events
        .filter((ev) => ev.title.trim() && /^\d{4}-\d{2}-\d{2}$/.test(ev.startDate))
        .map((ev) => ({
          academicYear: targetYear,
          semester: ev.semester,
          title: ev.title.trim(),
          startDate: ev.startDate,
          endDate: ev.endDate >= ev.startDate ? ev.endDate : ev.startDate,
          category: ev.category,
          notes: ev.notes.trim(),
          sourceFile: preview.fileName,
        }));

      await saveKaldikEventsBulk(
        uid,
        itemsToSave,
        replaceExistingOnSave ? targetYear : undefined
      );
      await onRefreshAll();
      setSelectedYear(targetYear);
      setPreview(null);
      setFeedback(
        `${itemsToSave.length} agenda Kalender Pendidikan dari "${preview.fileName}" berhasil disimpan dan ditampilkan di kalender.`
      );
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'Gagal menyimpan hasil Kaldik ke database.'
      );
    } finally {
      setSavingBulk(false);
    }
  };

  const openNewForm = (presetDate?: string) => {
    const fallbackDate = presetDate || `${parseAcademicYears(selectedYear).startYear}-07-13`;
    const month = Number(fallbackDate.slice(5, 7));
    setEditing(null);
    setFormTitle('');
    setFormStartDate(fallbackDate);
    setFormEndDate(fallbackDate);
    setFormCategory('Kegiatan Sekolah');
    setFormSemester(month >= 7 ? 'Ganjil' : 'Genap');
    setFormAcademicYear(selectedYear);
    setFormNotes('');
    setShowForm(true);
  };

  const openEditForm = (ev: KaldikEvent) => {
    setEditing(ev);
    setFormTitle(ev.title);
    setFormStartDate(ev.startDate);
    setFormEndDate(ev.endDate);
    setFormCategory(ev.category);
    setFormSemester(ev.semester);
    setFormAcademicYear(ev.academicYear);
    setFormNotes(ev.notes || '');
    setShowForm(true);
  };

  const handleSaveSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formStartDate) return;
    setSavingSingle(true);
    setFeedback(null);
    try {
      const end = formEndDate && formEndDate >= formStartDate ? formEndDate : formStartDate;
      await saveKaldikEvent(
        uid,
        {
          academicYear: formAcademicYear.trim() || selectedYear,
          semester: formSemester,
          title: formTitle.trim(),
          startDate: formStartDate,
          endDate: end,
          category: formCategory,
          notes: formNotes.trim(),
          sourceFile: editing?.sourceFile || 'Input Manual',
        },
        editing?.id
      );
      await onRefreshAll();
      setShowForm(false);
      setFeedback(editing ? 'Agenda Kaldik berhasil diperbarui.' : 'Agenda Kaldik baru berhasil ditambahkan.');
    } finally {
      setSavingSingle(false);
    }
  };

  const handleDeleteSingle = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await deleteKaldikEvent(id);
      await onRefreshAll();
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearYear = async () => {
    setClearingYear(true);
    setFeedback(null);
    try {
      await deleteKaldikEventsByYear(uid, selectedYear);
      await onRefreshAll();
      setConfirmClearYear(false);
      setFeedback(`Seluruh data Kalender Pendidikan tahun ajaran ${selectedYear} telah dihapus.`);
    } finally {
      setClearingYear(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['Tahun Ajaran', 'Semester', 'Tanggal Mulai', 'Tanggal Selesai', 'Kategori', 'Agenda / Kegiatan', 'Keterangan', 'Sumber'];
    const lines = filteredEvents.map((ev) =>
      [
        csvCell(ev.academicYear),
        csvCell(ev.semester),
        csvCell(ev.startDate),
        csvCell(ev.endDate),
        csvCell(ev.category),
        csvCell(ev.title),
        csvCell(ev.notes || ''),
        csvCell(ev.sourceFile || ''),
      ].join(',')
    );
    const csvContent = `\uFEFF${[header.join(','), ...lines].join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Kaldik_${selectedYear.replace('/', '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
