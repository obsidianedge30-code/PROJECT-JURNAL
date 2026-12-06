import { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarRange,
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  FileUp,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  deleteKaldikEvent,
  deleteKaldikEventsByYear,
  saveKaldikEvent,
  saveKaldikEventsBulk,
} from '../lib/firestoreService';
import { formatIndonesianDate } from '../lib/validation';
import { extractPdfMetadataAndText } from '../lib/pdfClient';
import {
  KALDIK_CATEGORIES,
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

interface DraftParsedEvent {
  localId: string;
  title: string;
  startDate: string;
  endDate: string;
  category: KaldikCategory;
  semester: 'Ganjil' | 'Genap';
  notes: string;
}

interface ParsedPreviewState {
  academicYear: string;
  sourceTitle: string;
  summary: string;
  fileName: string;
  events: DraftParsedEvent[];
}

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const SHORT_WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const CATEGORY_PRIORITY: Record<KaldikCategory, number> = {
  'Hari Libur': 6,
  'Libur Semester': 5,
  'Pembagian Rapor': 4,
  'Ujian / Asesmen': 3,
  'Kegiatan Sekolah': 2,
  'Hari Efektif': 1,
};

const CATEGORY_STYLES: Record<
  KaldikCategory,
  {
    swatch: string;
    cellBg: string;
    cellText: string;
    cellBorder: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
  }
> = {
  'Hari Efektif': {
    swatch: 'bg-emerald-600',
    cellBg: 'bg-emerald-50',
    cellText: 'text-emerald-900',
    cellBorder: 'border-emerald-300',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800',
    badgeBorder: 'border-emerald-200',
  },
  'Hari Libur': {
    swatch: 'bg-rose-600',
    cellBg: 'bg-rose-100',
    cellText: 'text-rose-950',
    cellBorder: 'border-rose-300',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-800',
    badgeBorder: 'border-rose-200',
  },
  'Ujian / Asesmen': {
    swatch: 'bg-amber-500',
    cellBg: 'bg-amber-100',
    cellText: 'text-amber-950',
    cellBorder: 'border-amber-300',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-900',
    badgeBorder: 'border-amber-200',
  },
  'Kegiatan Sekolah': {
    swatch: 'bg-sky-600',
    cellBg: 'bg-sky-100',
    cellText: 'text-sky-950',
    cellBorder: 'border-sky-300',
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-800',
    badgeBorder: 'border-sky-200',
  },
  'Pembagian Rapor': {
    swatch: 'bg-indigo-600',
    cellBg: 'bg-indigo-100',
    cellText: 'text-indigo-950',
    cellBorder: 'border-indigo-300',
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-800',
    badgeBorder: 'border-indigo-200',
  },
  'Libur Semester': {
    swatch: 'bg-purple-600',
    cellBg: 'bg-purple-100',
    cellText: 'text-purple-950',
    cellBorder: 'border-purple-300',
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-800',
    badgeBorder: 'border-purple-200',
  },
};

function parseAcademicYears(yearStr: string): { startYear: number; endYear: number } {
  const match = yearStr.match(/(\d{4})\s*[/\-]\s*(\d{4})/);
  if (match) {
    const startYear = Number(match[1]);
    const endYear = Number(match[2]);
    if (startYear >= 2000 && endYear >= startYear) {
      return { startYear, endYear };
    }
  }
  const single = yearStr.match(/(\d{4})/);
  const base = single ? Number(single[1]) : 2026;
  return { startYear: base, endYear: base + 1 };
}

function toIsoDate(year: number, monthIndex0: number, day: number): string {
  const m = String(monthIndex0 + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

function csvCell(val: string): string {
  const safe = val.replace(/"/g, '""');
  return `"${safe}"`;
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
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Kalender Pendidikan (Kaldik)</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Unggah file PDF (termasuk PDF scan), foto/gambar, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), HTML, CSV, atau teks Kaldik agar terbaca cermat menjadi kalender visual.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            aria-label="Pilih Tahun Ajaran"
            className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                TA {yr}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => openNewForm()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Agenda</span>
          </button>

          {yearEvents.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak Kaldik</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Upload & Auto-Read Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Impor &amp; Baca Otomatis File Kaldik
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Mendukung PDF Kalender Pendidikan (teks maupun scan), foto/gambar (PNG/JPG/WEBP), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), HTML, CSV, maupun TXT (maks. 18 MB).
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <FileText className="w-4 h-4 text-emerald-700" />
            <FileSpreadsheet className="w-4 h-4 text-indigo-700" />
            <span>Otomatis ekstrak tanggal &amp; kategori</span>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.bmp,.docx,.xlsx,.xlsm,.pptx,.csv,.txt,.tsv,.md,.html,.htm"
          onChange={(e) => void handleFileSelected(e.target.files?.[0])}
          className="hidden"
        />

        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (!parsingFile) fileInputRef.current?.click();
          }}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !parsingFile) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (!parsingFile) {
              void handleFileSelected(e.dataTransfer.files?.[0]);
            }
          }}
          className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
            dragActive
              ? 'border-emerald-600 bg-emerald-50/70'
              : 'border-slate-300 bg-slate-50/60 hover:border-emerald-500 hover:bg-emerald-50/30'
          } ${parsingFile ? 'pointer-events-none opacity-80' : ''}`}
        >
          {parsingFile ? (
            <div className="space-y-2 py-2">
              <Loader2 className="w-7 h-7 text-emerald-700 animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-900">
                Sedang membaca dokumen &ldquo;{parsingFileName}&rdquo;...
              </p>
              <p className="text-xs text-slate-500">
                Sistem sedang mengenali tanggal efektif, hari libur, jadwal ujian, pembagian rapor, dan libur semester.
              </p>
            </div>
          ) : (
            <div className="space-y-2 py-1">
              <FileUp className="w-7 h-7 text-emerald-700 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">
                Klik untuk memilih file Kaldik atau seret dokumen ke kotak ini
              </p>
              <p className="text-xs text-slate-500">
                Format diterima: PDF · PNG · JPG · WEBP · DOCX · XLSX · PPTX · HTML · CSV · TXT
              </p>
            </div>
          )}
        </div>

        {parseError && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800">
            {parseError}
          </div>
        )}

        {feedback && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800 flex items-center justify-between gap-3">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Tutup pesan"
              className="text-emerald-700 hover:text-emerald-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>

      {/* Editable Preview of Extracted Kaldik Events */}
      {preview && (
        <section className="bg-white border border-indigo-200 rounded-xl p-6 space-y-5 no-print">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-800">
                <span>HASIL PEMBACAAN KALDIK</span>
                <span className="text-slate-300">·</span>
                <span className="tabular-nums">{preview.events.length} agenda ditemukan</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">{preview.sourceTitle}</h3>
              {preview.summary && (
                <p className="text-xs text-slate-600 leading-relaxed">{preview.summary}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Tahun Ajaran Target
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={preview.academicYear}
                  onChange={(e) =>
                    setPreview((prev) =>
                      prev ? { ...prev, academicYear: e.target.value } : null
                    )
                  }
                  className="w-28 px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingBulk || preview.events.length === 0}
                onClick={handleSaveParsedPreview}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                <span>{savingBulk ? 'Menyimpan...' : 'Terapkan ke Kalender Pendidikan'}</span>
              </button>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={replaceExistingOnSave}
              onChange={(e) => setReplaceExistingOnSave(e.target.checked)}
              className="rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
            />
            <span>
              Ganti data Kaldik lama pada tahun ajaran <strong className="font-mono">{preview.academicYear}</strong> (hapus centang jika ingin menggabungkan dengan data yang sudah ada)
            </span>
          </label>

          <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-96 overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                <tr>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 w-32">Mulai</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 w-32">Selesai</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 min-w-[200px]">Nama Kegiatan / Agenda</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 w-40">Kategori</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 w-24">Semester</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 min-w-[160px]">Keterangan</th>
                  <th className="py-2.5 px-2 text-right font-semibold text-slate-700 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {preview.events.map((ev) => (
                  <tr key={ev.localId} className="hover:bg-slate-50/70">
                    <td className="p-2">
                      <input
                        type="date"
                        value={ev.startDate}
                        onChange={(e) =>
                          setPreview((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  events: prev.events.map((item) =>
                                    item.localId === ev.localId
                                      ? { ...item, startDate: e.target.value }
                                      : item
                                  ),
                                }
                              : null
                          )
                        }
                        className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="date"
                        value={ev.endDate}
                        onChange={(e) =>
                          setPreview((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  events: prev.events.map((item) =>
                                    item.localId === ev.localId
                                      ? { ...item, endDate: e.target.value }
                                      : item
                                  ),
                                }
                              : null
                          )
                        }
                        className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        maxLength={140}
                        value={ev.title}
                        onChange={(e) =>
                          setPreview((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  events: prev.events.map((item) =>
                                    item.localId === ev.localId
                                      ? { ...item, title: e.target.value }
                                      : item
                                  ),
                                }
                              : null
                          )
                        }
                        className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                      />
                    </td>
                    <td className="p-2">
                      <select
                        value={ev.category}
                        onChange={(e) =>
                          setPreview((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  events: prev.events.map((item) =>
                                    item.localId === ev.localId
                                      ? { ...item, category: e.target.value as KaldikCategory }
                                      : item
                                  ),
                                }
                              : null
                          )
                        }
                        className="w-full px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                      >
                        {KALDIK_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2">
                      <select
                        value={ev.semester}
                        onChange={(e) =>
                          setPreview((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  events: prev.events.map((item) =>
                                    item.localId === ev.localId
                                      ? { ...item, semester: e.target.value as 'Ganjil' | 'Genap' }
                                      : item
                                  ),
                                }
                              : null
                          )
                        }
                        className="w-full px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                      >
                        <option value="Ganjil">Ganjil</option>
                        <option value="Genap">Genap</option>
                      </select>
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        maxLength={300}
                        value={ev.notes}
                        onChange={(e) =>
                          setPreview((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  events: prev.events.map((item) =>
                                    item.localId === ev.localId
                                      ? { ...item, notes: e.target.value }
                                      : item
                                  ),
                                }
                              : null
                          )
                        }
                        className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                      />
                    </td>
                    <td className="p-2 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setPreview((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  events: prev.events.filter((item) => item.localId !== ev.localId),
                                }
                              : null
                          )
                        }
                        aria-label="Hapus baris pratinjau"
                        className="p-1 text-slate-400 hover:text-rose-600 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Manual Add/Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSaveSingle}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 no-print"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-semibold text-slate-900">
              {editing ? 'Ubah Agenda Kalender Pendidikan' : 'Tambah Agenda Kalender Pendidikan'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Tutup
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Kegiatan / Hari Libur *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Contoh: Sumatif Tengah Semester (STS) Ganjil"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Kategori *
              </label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as KaldikCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {KALDIK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tanggal Mulai *
              </label>
              <input
                type="date"
                required
                value={formStartDate}
                onChange={(e) => {
                  setFormStartDate(e.target.value);
                  if (!formEndDate || formEndDate < e.target.value) {
                    setFormEndDate(e.target.value);
                  }
                  const month = Number(e.target.value.slice(5, 7));
                  if (month >= 1 && month <= 12) {
                    setFormSemester(month >= 7 ? 'Ganjil' : 'Genap');
                  }
                }}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tanggal Selesai *
              </label>
              <input
                type="date"
                required
                min={formStartDate}
                value={formEndDate}
                onChange={(e) => setFormEndDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Semester
                </label>
                <select
                  value={formSemester}
                  onChange={(e) => setFormSemester(e.target.value as 'Ganjil' | 'Genap')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tahun Ajaran
                </label>
                <input
                  type="text"
                  required
                  maxLength={20}
                  value={formAcademicYear}
                  onChange={(e) => setFormAcademicYear(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Keterangan Tambahan (Opsional)
              </label>
              <input
                type="text"
                maxLength={300}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder="Contoh: Berlaku untuk Kelas VII, VIII, dan IX"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingSingle}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors"
            >
              {savingSingle ? 'Menyimpan...' : 'Simpan Agenda'}
            </button>
          </div>
        </form>
      )}

      {/* Summary KPI & Controls Strip */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Print Kop */}
        <div className="hidden print:block p-6 border-b border-slate-200">
          <h1 className="text-lg font-bold text-slate-900">
            KALENDER PENDIDIKAN TAHUN AJARAN {selectedYear}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            {profile?.schoolName || 'Sekolah Menengah Pertama'} · Guru Pengampu: {profile?.name || 'Guru PAI'}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 border-b border-slate-200">
          <div className="p-4 sm:p-5">
            <p className="text-xs text-slate-500">Total Hari Efektif ({workWeekMode} Hari/Mgg)</p>
            <p className="text-2xl font-bold text-emerald-700 tabular-nums font-mono mt-1">
              {totalStats.effective} <span className="text-xs font-normal text-slate-500">hari</span>
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-slate-500">Perkiraan Pekan Efektif</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums font-mono mt-1">
              {totalStats.weeks} <span className="text-xs font-normal text-slate-500">pekan</span>
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-slate-500">Hari Libur (Hari Kerja)</p>
            <p className="text-2xl font-bold text-rose-700 tabular-nums font-mono mt-1">
              {totalStats.holidays} <span className="text-xs font-normal text-slate-500">hari</span>
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-slate-500">Agenda Kaldik Tercatat</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums font-mono mt-1">
              {filteredEvents.length} <span className="text-xs font-normal text-slate-500">agenda</span>
            </p>
          </div>
        </div>

        {/* Toolbar: View Switcher + Semester + Work Week + Legend */}
        <div className="p-4 sm:px-5 space-y-4 bg-slate-50/70">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode('kalendar')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  viewMode === 'kalendar'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Tampilan Matriks Kaldik</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('daftar')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  viewMode === 'daftar'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <CalendarRange className="w-3.5 h-3.5" />
                <span>Daftar Agenda ({filteredEvents.length})</span>
              </button>

              <span className="text-slate-300 mx-1 hidden sm:inline">|</span>

              {(['all', 'Ganjil', 'Genap'] as const).map((sem) => (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSemesterFilter(sem)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    semesterFilter === sem
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {sem === 'all' ? '12 Bulan (Full)' : `Semester ${sem}`}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter Kategori Kaldik"
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
              >
                <option value="all">Semua Kategori</option>
                {KALDIK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={workWeekMode}
                onChange={(e) => setWorkWeekMode(Number(e.target.value) as 5 | 6)}
                aria-label="Pola Hari Sekolah"
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
              >
                <option value={5}>5 Hari Sekolah (Sen–Jum)</option>
                <option value={6}>6 Hari Sekolah (Sen–Sab)</option>
              </select>

              {yearEvents.length > 0 && !confirmClearYear && (
                <button
                  type="button"
                  onClick={() => setConfirmClearYear(true)}
                  className="px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                >
                  Kosongkan TA {selectedYear}
                </button>
              )}
              {confirmClearYear && (
                <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg">
                  <span className="text-xs text-rose-900">Hapus semua?</span>
                  <button
                    type="button"
                    disabled={clearingYear}
                    onClick={handleClearYear}
                    className="px-2 py-0.5 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded"
                  >
                    {clearingYear ? '...' : 'Ya'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearYear(false)}
                    className="px-2 py-0.5 text-xs text-slate-600 hover:text-slate-900"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 border-t border-slate-200/80 text-xs">
            <span className="font-semibold text-slate-600">Legenda Warna:</span>
            {KALDIK_CATEGORIES.map((cat) => (
              <span key={cat} className="inline-flex items-center gap-1.5 text-slate-700">
                <span className={`w-3 h-3 rounded-xs shrink-0 ${CATEGORY_STYLES[cat].swatch}`} aria-hidden="true" />
                <span>{cat}</span>
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <span className="w-3 h-3 rounded-xs shrink-0 bg-rose-50 border border-rose-200" aria-hidden="true" />
              <span>Hari Minggu</span>
            </span>
          </div>
        </div>
      </div>

      {/* Selected Day Detail Bar (when user clicks a date cell) */}
      {selectedDate && viewMode === 'kalendar' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 no-print">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Detail Tanggal: {formatIndonesianDate(selectedDate)}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedDate('')}
                className="text-xs text-slate-400 hover:text-slate-700"
              >
                Tutup
              </button>
            </div>
            {selectedDateEvents.length === 0 ? (
              <p className="text-xs text-slate-500">
                Tidak ada agenda khusus tercatat pada tanggal ini (Hari Efektif normal sesuai pola hari sekolah).
              </p>
            ) : (
              <div className="space-y-2">
                {selectedDateEvents.map((ev) => {
                  const st = CATEGORY_STYLES[ev.category];
                  return (
                    <div
                      key={ev.id}
                      className={`p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${st.badgeBg} ${st.badgeBorder}`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`w-2 h-2 rounded-xs shrink-0 ${st.swatch}`} aria-hidden="true" />
                          <span className={`text-xs font-bold ${st.badgeText}`}>{ev.category}</span>
                          <span className="text-slate-300">·</span>
                          <span className="text-sm font-semibold text-slate-900">{ev.title}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 tabular-nums">
                          {ev.startDate === ev.endDate
                            ? formatIndonesianDate(ev.startDate)
                            : `${formatIndonesianDate(ev.startDate)} – ${formatIndonesianDate(ev.endDate)}`}
                          {ev.notes ? ` · ${ev.notes}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditForm(ev)}
                          aria-label="Ubah agenda"
                          className="p-1.5 text-slate-600 hover:text-slate-900 bg-white/80 rounded"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === ev.id}
                          onClick={() => handleDeleteSingle(ev.id)}
                          aria-label="Hapus agenda"
                          className="p-1.5 text-slate-600 hover:text-rose-700 bg-white/80 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => openNewForm(selectedDate)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah di Tanggal Ini</span>
          </button>
        </div>
      )}

      {/* VIEW 1: Official Indonesian Kaldik 12-Month Matrix Grid */}
      {viewMode === 'kalendar' ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {academicMonths.map(({ year, monthIndex, semester, label }) => {
            const firstDow = new Date(year, monthIndex, 1).getDay(); // 0=Min .. 6=Sab
            const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
            const stats = monthStatsMap.get(`${year}-${monthIndex}`) || {
              effectiveDays: 0,
              holidayDays: 0,
              examDays: 0,
              eventCount: 0,
            };

            const cells: (number | null)[] = [];
            for (let i = 0; i < firstDow; i += 1) cells.push(null);
            for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
            while (cells.length % 7 !== 0) cells.push(null);

            // Deduplicated events occurring within this month for the footer notes (authentic Kaldik style)
            const monthEventsMap = new Map<string, KaldikEvent>();
            for (let d = 1; d <= daysInMonth; d += 1) {
              const iso = toIsoDate(year, monthIndex, d);
              const dayEvs = eventsByDate.get(iso) || [];
              dayEvs.forEach((ev) => {
                if (!monthEventsMap.has(ev.id)) {
                  monthEventsMap.set(ev.id, ev);
                }
              });
            }
            const monthEvents = Array.from(monthEventsMap.values()).sort((a, b) =>
              a.startDate.localeCompare(b.startDate)
            );

            return (
              <article
                key={`${year}-${monthIndex}`}
                className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden break-inside-avoid"
              >
                {/* Month Card Header */}
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{label}</h3>
                    <p className="text-[11px] text-slate-500">Semester {semester}</p>
                  </div>
                  <div className="text-right tabular-nums text-[11px] font-mono">
                    <span className="font-semibold text-emerald-700">HE: {stats.effectiveDays}</span>
                    {stats.holidayDays > 0 && (
                      <span className="ml-2 font-semibold text-rose-700">Libur: {stats.holidayDays}</span>
                    )}
                  </div>
                </div>

                {/* 7-column Calendar Grid */}
                <div className="p-3">
                  <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
                    {SHORT_WEEKDAYS.map((wd, idx) => (
                      <div
                        key={wd}
                        className={`text-[11px] font-semibold py-1 ${
                          idx === 0
                            ? 'text-rose-600'
                            : idx === 6 && workWeekMode === 5
                              ? 'text-slate-400'
                              : 'text-slate-600'
                        }`}
                      >
                        {wd}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {cells.map((day, cellIdx) => {
                      if (!day) {
                        return <div key={`empty-${cellIdx}`} className="h-9 rounded-md bg-slate-50/40" />;
                      }

                      const iso = toIsoDate(year, monthIndex, day);
                      const dow = cellIdx % 7;
                      const dayEvs = eventsByDate.get(iso) || [];
                      const topEv = dayEvs[0];
                      const isSelected = selectedDate === iso;

                      let cellClass =
                        'bg-white border-slate-200 text-slate-800 hover:border-slate-400';
                      if (topEv) {
                        const st = CATEGORY_STYLES[topEv.category];
                        cellClass = `${st.cellBg} ${st.cellBorder} ${st.cellText} font-semibold`;
                      } else if (dow === 0) {
                        cellClass = 'bg-rose-50/60 border-rose-200/70 text-rose-600';
                      } else if (dow === 6 && workWeekMode === 5) {
                        cellClass = 'bg-slate-50 border-slate-200/70 text-slate-400';
                      }

                      return (
                        <button
                          key={iso}
                          type="button"
                          title={
                            dayEvs.length > 0
                              ? dayEvs.map((e) => `${e.category}: ${e.title}`).join('\n')
                              : formatIndonesianDate(iso)
                          }
                          onClick={() => setSelectedDate(iso)}
                          className={`h-9 rounded-md border flex flex-col items-center justify-center relative transition-colors tabular-nums text-xs ${cellClass} ${
                            isSelected ? 'ring-2 ring-slate-900 ring-offset-1' : ''
                          }`}
                        >
                          <span>{day}</span>
                          {dayEvs.length > 0 && (
                            <span className="flex items-center gap-0.5 mt-0.5">
                              {dayEvs.slice(0, 3).map((e) => (
                                <span
                                  key={e.id}
                                  className={`w-1.5 h-1.5 rounded-xs ${CATEGORY_STYLES[e.category].swatch}`}
                                />
                              ))}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Month Agenda Footnotes (Just like printed Indonesian Kaldik PDFs) */}
                <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/40 flex-1 space-y-1.5">
                  {monthEvents.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      Tidak ada agenda khusus tercatat bulan ini.
                    </p>
                  ) : (
                    monthEvents.map((ev) => {
                      const st = CATEGORY_STYLES[ev.category];
                      const startDay = Number(ev.startDate.slice(8, 10));
                      const endDay = Number(ev.endDate.slice(8, 10));
                      const startMonth = Number(ev.startDate.slice(5, 7)) - 1;
                      const endMonth = Number(ev.endDate.slice(5, 7)) - 1;
                      let dateLabel = `${startDay}`;
                      if (ev.startDate !== ev.endDate) {
                        dateLabel =
                          startMonth === endMonth
                            ? `${startDay}–${endDay}`
                            : `${startDay} ${INDONESIAN_MONTHS[startMonth].slice(0, 3)}–${endDay} ${INDONESIAN_MONTHS[endMonth].slice(0, 3)}`;
                      }

                      return (
                        <div
                          key={ev.id}
                          className="flex items-start justify-between gap-2 text-[11px] leading-snug group"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedDate(ev.startDate)}
                            className="flex items-start gap-1.5 text-left text-slate-700 hover:text-slate-950 min-w-0"
                          >
                            <span
                              className={`w-2 h-2 rounded-xs shrink-0 mt-1 ${st.swatch}`}
                              aria-hidden="true"
                            />
                            <span className="font-mono font-semibold text-slate-900 shrink-0 tabular-nums">
                              {dateLabel}:
                            </span>
                            <span className="truncate">{ev.title}</span>
                          </button>
                          <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0 no-print">
                            <button
                              type="button"
                              onClick={() => openEditForm(ev)}
                              aria-label="Ubah agenda"
                              className="p-0.5 text-slate-400 hover:text-slate-800"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === ev.id}
                              onClick={() => handleDeleteSingle(ev.id)}
                              aria-label="Hapus agenda"
                              className="p-0.5 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* VIEW 2: Chronological Agenda List & Search */
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari agenda, ujian, atau hari libur..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              Menampilkan {filteredEvents.length} agenda pada TA {selectedYear}
            </span>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">
                Belum ada agenda Kalender Pendidikan untuk filter ini
              </p>
              <p className="text-xs text-slate-500">
                Unggah file PDF/gambar/Word/Excel Kaldik di atas atau tambahkan agenda secara manual.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Tanggal</th>
                    <th className="py-3 px-4 font-semibold">Semester</th>
                    <th className="py-3 px-4 font-semibold">Kategori</th>
                    <th className="py-3 px-4 font-semibold">Agenda / Kegiatan</th>
                    <th className="py-3 px-4 font-semibold">Keterangan</th>
                    <th className="py-3 px-4 text-right font-semibold no-print">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEvents.map((ev) => {
                    const st = CATEGORY_STYLES[ev.category];
                    return (
                      <tr key={ev.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                          {ev.startDate === ev.endDate
                            ? formatIndonesianDate(ev.startDate)
                            : `${formatIndonesianDate(ev.startDate)} – ${formatIndonesianDate(ev.endDate)}`}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {ev.semester}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border ${st.badgeBg} ${st.badgeText} ${st.badgeBorder}`}
                          >
                            <span className={`w-2 h-2 rounded-xs shrink-0 ${st.swatch}`} aria-hidden="true" />
                            <span>{ev.category}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">{ev.title}</td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          {ev.notes || '—'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap no-print">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditForm(ev)}
                              aria-label="Ubah agenda"
                              className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === ev.id}
                              onClick={() => handleDeleteSingle(ev.id)}
                              aria-label="Hapus agenda"
                              className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
