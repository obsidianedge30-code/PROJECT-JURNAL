import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { deleteLkpd, saveLkpd } from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import {
  PAI_ELEMENTS,
  subjectUsesPaiElements,
  type CurriculumItem,
  type ElementPai,
  type LkpdWorksheet,
  type TeacherProfile,
  type Textbook,
} from '../types/pai';

interface LkpdViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  lkpds: LkpdWorksheet[];
  curriculumItems: CurriculumItem[];
  textbooks: Textbook[];
  initialSelectedLkpdId?: string;
  initialFilterBookId?: string;
  onClearExternalFilter?: () => void;
  onRefreshAll: () => Promise<void>;
  onNavigateToBooks: () => void;
}

interface GeneratedLkpdApiResponse {
  lkpd?: {
    lkpdTitle: string;
    learningObjectives: string;
    toolsAndMaterials: string;
    workSteps: string;
    activitiesAndQuestions: string;
    assessmentRubric: string;
    estimatedMinutes: number;
  };
  error?: string;
}

export function LkpdView({
  uid,
  profile,
  subjects,
  lkpds,
  curriculumItems,
  textbooks,
  initialSelectedLkpdId,
  initialFilterBookId,
  onClearExternalFilter,
  onRefreshAll,
  onNavigateToBooks,
}: LkpdViewProps) {
  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [filterGrade, setFilterGrade] = useState<'all' | '7' | '8' | '9'>('all');
  const [filterSemester, setFilterSemester] = useState<'all' | 'Ganjil' | 'Genap'>('all');
  const [filterBookId, setFilterBookId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedId, setSelectedId] = useState<string>('');
  const [includeRubricInPrint, setIncludeRubricInPrint] = useState(false);

  // Edit / Create Manual Modal
  const [showEditor, setShowEditor] = useState(false);
  const [editingLkpd, setEditingLkpd] = useState<LkpdWorksheet | null>(null);
  const [formSubject, setFormSubject] = useState(subjects[0] || '');
  const [formGrade, setFormGrade] = useState<'7' | '8' | '9'>('7');
  const [formSemester, setFormSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [formElement, setFormElement] = useState<ElementPai>("Al-Qur'an dan Hadis");
  const [formKdCode, setFormKdCode] = useState('');
  const [formTopicTitle, setFormTopicTitle] = useState('');
  const [formLkpdTitle, setFormLkpdTitle] = useState('');
  const [formCompetencyBasic, setFormCompetencyBasic] = useState('');
  const [formIndicators, setFormIndicators] = useState('');
  const [formObjectives, setFormObjectives] = useState('');
  const [formTools, setFormTools] = useState('');
  const [formSteps, setFormSteps] = useState('');
  const [formActivities, setFormActivities] = useState('');
  const [formRubric, setFormRubric] = useState('');
  const [formMinutes, setFormMinutes] = useState('60');
  const [formBookId, setFormBookId] = useState('');
  const [formCurriculumId, setFormCurriculumId] = useState('');
  const [formPageRange, setFormPageRange] = useState('');

  // Generate from Curriculum Item Modal
  const [showPickerModal, setShowPickerModal] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [generatingForId, setGeneratingForId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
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

  const openManualCreate = () => {
    const subj = filterSubject !== 'all' ? filterSubject : subjects[0] || '';
    setEditingLkpd(null);
    setFormSubject(subj);
    setFormGrade(filterGrade !== 'all' ? filterGrade : '7');
    setFormSemester(filterSemester !== 'all' ? filterSemester : profile?.semester || 'Ganjil');
    setFormElement(subjectUsesPaiElements(subj) ? "Al-Qur'an dan Hadis" : 'Umum');
    setFormKdCode('');
    setFormTopicTitle('');
    setFormLkpdTitle('');
    setFormCompetencyBasic('');
    setFormIndicators('');
    setFormObjectives('');
    setFormTools('1. Buku Ajar & Al-Qur’an\n2. Alat tulis');
    setFormSteps(
      '1. Bacalah basmalah dan tujuan pembelajaran dengan cermat.\n2. Pelajari ringkasan materi pada buku ajar.\n3. Kerjakan seluruh tugas dan pertanyaan di bawah ini dengan teliti.'
    );
    setFormActivities('');
    setFormRubric(
      '• Ketepatan konsep & isi jawaban (40%)\n• Kelengkapan uraian & analisis (35%)\n• Kerapian & sikap kerja (25%)'
    );
    setFormMinutes('60');
    setFormBookId('');
    setFormCurriculumId('');
    setFormPageRange('');
    setShowEditor(true);
  };

  const openEditModal = (item: LkpdWorksheet) => {
    setEditingLkpd(item);
    setFormSubject(item.subject);
    setFormGrade(item.gradeLevel);
    setFormSemester(item.semester);
    setFormElement(item.elementPai);
    setFormKdCode(item.kdCode || '');
    setFormTopicTitle(item.topicTitle);
    setFormLkpdTitle(item.lkpdTitle);
    setFormCompetencyBasic(item.competencyBasic);
    setFormIndicators(item.indicators);
    setFormObjectives(item.learningObjectives);
    setFormTools(item.toolsAndMaterials || '');
    setFormSteps(item.workSteps);
    setFormActivities(item.activitiesAndQuestions);
    setFormRubric(item.assessmentRubric);
    setFormMinutes(String(item.estimatedMinutes || 60));
    setFormBookId(item.bookId || '');
    setFormCurriculumId(item.curriculumItemId || '');
    setFormPageRange(item.pageRange || '');
    setShowEditor(true);
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTopicTitle.trim() || !formLkpdTitle.trim() || !formActivities.trim()) return;
    const usesElements = subjectUsesPaiElements(formSubject);
    setSaving(true);
    setFeedback(null);
    try {
      const savedId = await saveLkpd(
        uid,
        {
          subject: formSubject || subjects[0],
          gradeLevel: formGrade,
          semester: formSemester,
          elementPai: usesElements
            ? formElement === 'Umum'
              ? "Al-Qur'an dan Hadis"
              : formElement
            : 'Umum',
          kdCode: formKdCode.trim(),
          topicTitle: formTopicTitle.trim(),
          lkpdTitle: formLkpdTitle.trim(),
          competencyBasic:
            formCompetencyBasic.trim() || `Memahami dan menerapkan materi ${formTopicTitle.trim()}.`,
          indicators:
            formIndicators.trim() || `1. Memahami pokok bahasan ${formTopicTitle.trim()}.`,
          learningObjectives:
            formObjectives.trim() ||
            `Peserta didik mampu memahami dan mempraktikkan materi ${formTopicTitle.trim()}.`,
          toolsAndMaterials: formTools.trim(),
          workSteps: formSteps.trim(),
          activitiesAndQuestions: formActivities.trim(),
          assessmentRubric: formRubric.trim(),
          estimatedMinutes: Math.max(10, Math.min(240, Number(formMinutes) || 60)),
          bookId: formBookId,
          curriculumItemId: formCurriculumId,
          pageRange: formPageRange,
        },
        editingLkpd?.id
      );
      await onRefreshAll();
      setSelectedId(savedId);
      setShowEditor(false);
      setFeedback({
        type: 'success',
        message: editingLkpd
          ? 'Perubahan LKPD berhasil disimpan.'
          : 'LKPD baru berhasil dibuat dan siap dicetak.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menyimpan LKPD.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateFromCurriculum = async (curr: CurriculumItem) => {
    if (generatingForId) return;
    setGeneratingForId(curr.id);
    setFeedback(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Sesi masuk tidak aktif. Silakan masuk ulang.');
      }
      const res = await fetch('/api/lkpd/generate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: curr.subject,
          gradeLevel: curr.gradeLevel,
          semester: curr.semester,
          elementPai: curr.elementPai,
          kdCode: curr.kdCode,
          topicTitle: curr.topicTitle,
          competencyBasic: curr.competencyBasic,
          indicators: curr.indicators,
          subMaterials: curr.subMaterials,
          allocationJp: curr.allocationJp,
          pageRange: curr.pageRange,
          bookId: curr.bookId,
        }),
      });
      const data = (await res.json()) as GeneratedLkpdApiResponse;
      if (!res.ok || !data.lkpd) {
        throw new Error(data.error || 'Gagal menyusun LKPD otomatis.');
      }

      const newId = await saveLkpd(uid, {
        subject: curr.subject,
        gradeLevel: curr.gradeLevel,
        semester: curr.semester,
        elementPai: curr.elementPai,
        kdCode: curr.kdCode || '',
        topicTitle: curr.topicTitle,
        lkpdTitle: data.lkpd.lkpdTitle,
        competencyBasic: curr.competencyBasic,
        indicators: curr.indicators,
        learningObjectives: data.lkpd.learningObjectives,
        toolsAndMaterials: data.lkpd.toolsAndMaterials,
        workSteps: data.lkpd.workSteps,
        activitiesAndQuestions: data.lkpd.activitiesAndQuestions,
        assessmentRubric: data.lkpd.assessmentRubric,
        estimatedMinutes: data.lkpd.estimatedMinutes,
        bookId: curr.bookId || '',
        curriculumItemId: curr.id,
        pageRange: curr.pageRange || '',
      });

      await onRefreshAll();
      setSelectedId(newId);
      setShowPickerModal(false);
      setFeedback({
        type: 'success',
        message: `LKPD "${data.lkpd.lkpdTitle}" berhasil disusun otomatis dari Materi, KD & IPK.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menyusun LKPD otomatis.',
      });
    } finally {
      setGeneratingForId(null);
    }
  };

  const handleRegenerateActive = async (item: LkpdWorksheet) => {
    if (regenerating) return;
    setRegenerating(true);
    setFeedback(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Sesi masuk tidak aktif.');
      }
      const linkedCurr = curriculumItems.find((c) => c.id === item.curriculumItemId);
      const res = await fetch('/api/lkpd/generate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: item.subject,
          gradeLevel: item.gradeLevel,
          semester: item.semester,
          elementPai: item.elementPai,
          kdCode: item.kdCode,
          topicTitle: item.topicTitle,
          competencyBasic: item.competencyBasic,
          indicators: item.indicators,
          subMaterials: linkedCurr?.subMaterials || '',
          allocationJp: linkedCurr?.allocationJp || 6,
          pageRange: item.pageRange,
          bookId: item.bookId,
        }),
      });
      const data = (await res.json()) as GeneratedLkpdApiResponse;
      if (!res.ok || !data.lkpd) {
        throw new Error(data.error || 'Gagal menyusun ulang LKPD.');
      }
      await saveLkpd(
        uid,
        {
          ...item,
          lkpdTitle: data.lkpd.lkpdTitle,
          learningObjectives: data.lkpd.learningObjectives,
          toolsAndMaterials: data.lkpd.toolsAndMaterials,
          workSteps: data.lkpd.workSteps,
          activitiesAndQuestions: data.lkpd.activitiesAndQuestions,
          assessmentRubric: data.lkpd.assessmentRubric,
          estimatedMinutes: data.lkpd.estimatedMinutes,
        },
        item.id
      );
      await onRefreshAll();
      setFeedback({
        type: 'success',
        message: `Isi soal & aktivitas pada "${data.lkpd.lkpdTitle}" berhasil diperbarui.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal memperbarui isi LKPD.',
      });
    } finally {
      setRegenerating(false);
    }
  };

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

  const filteredCurriculumChoices = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return curriculumItems.filter((c) => {
      if (!q) return true;
      return `${c.topicTitle} ${c.kdCode || ''} ${c.subject} Kelas ${c.gradeLevel}`
        .toLowerCase()
        .includes(q);
    });
  }, [curriculumItems, pickerSearch]);

  const activeTheme = activeLkpd
    ? getSubjectTheme(activeLkpd.subject, subjects)
    : getSubjectTheme(subjects[0], subjects);
  const editorTheme = getSubjectTheme(formSubject || subjects[0], subjects);
  const editorUsesElements = subjectUsesPaiElements(formSubject || subjects[0]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            LKPD Siswa (Lembar Kerja Peserta Didik)
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            LKPD otomatis disusun setiap kali Anda mengunggah buku ajar atau dipilih langsung dari Materi, KD &amp; IPK. Siap diedit dan dicetak untuk siswa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setPickerSearch('');
              setShowPickerModal(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>Buat LKPD dari Materi/KD</span>
          </button>

          <button
            type="button"
            onClick={openManualCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Manual</span>
          </button>
        </div>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-sm no-print ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterSubject('all')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              filterSubject === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Semua Mapel
          </button>
          {subjects.map((subj) => {
            const theme = getSubjectTheme(subj, subjects);
            const active = filterSubject === subj;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setFilterSubject(subj)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  active ? theme.activeSegment : theme.inactiveSegment
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
                  aria-hidden="true"
                />
                <span>{subj}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul LKPD, bab, KD, soal..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value as 'all' | '7' | '8' | '9')}
              aria-label="Filter Jenjang Kelas LKPD"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Semua Kelas (VII–IX)</option>
              <option value="7">Kelas VII (7)</option>
              <option value="8">Kelas VIII (8)</option>
              <option value="9">Kelas IX (9)</option>
            </select>

            <select
              value={filterSemester}
              onChange={(e) => setFilterSemester(e.target.value as 'all' | 'Ganjil' | 'Genap')}
              aria-label="Filter Semester LKPD"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Semua Semester</option>
              <option value="Ganjil">Semester Ganjil</option>
              <option value="Genap">Semester Genap</option>
            </select>

            {textbooks.length > 0 && (
              <select
                value={filterBookId}
                onChange={(e) => {
                  setFilterBookId(e.target.value);
                  if (e.target.value === 'all') onClearExternalFilter?.();
                }}
                aria-label="Filter Sumber Buku Ajar"
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700 max-w-[220px]"
              >
                <option value="all">Semua Sumber Buku</option>
                {textbooks.map((bk) => (
                  <option key={bk.id} value={bk.id}>
                    Buku: {bk.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {filteredLkpds.length} lembar LKPD
          </span>
        </div>
      </div>

      {/* Empty State or Master-Detail Printable Workspace */}
      {filteredLkpds.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3 no-print">
          <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800">
              {lkpds.length === 0
                ? 'Belum ada LKPD Siswa yang tersimpan'
                : 'Tidak ada LKPD yang sesuai dengan filter'}
            </p>
            <p className="text-xs text-slate-500 max-w-lg mx-auto">
              {lkpds.length === 0
                ? 'Unggah buku ajar di menu "Buku & Bahan Ajar" agar seluruh LKPD per bab dibuat otomatis, atau klik "Buat LKPD dari Materi/KD" di atas.'
                : 'Coba ubah filter mata pelajaran, kelas, semester, atau sumber buku ajar.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onNavigateToBooks}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Unggah Buku Ajar</span>
            </button>
            {curriculumItems.length > 0 && (
              <button
                type="button"
                onClick={() => setShowPickerModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Susun dari Materi, KD &amp; IPK</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Master List */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden no-print">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Daftar LKPD Tersedia</span>
              <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                {filteredLkpds.length} bab
              </span>
            </div>
            <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
              {filteredLkpds.map((item) => {
                const theme = getSubjectTheme(item.subject, subjects);
                const isActive = activeLkpd?.id === item.id;
                const sourceBook = item.bookId ? textbookById.get(item.bookId) : undefined;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left p-4 transition-colors space-y-1.5 ${
                      isActive ? theme.activeListRow : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className={`inline-flex items-center gap-1.5 font-semibold ${theme.subTextAccent}`}>
                        <span
                          className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`}
                          aria-hidden="true"
                        />
                        <span className="truncate max-w-[190px]">{item.subject}</span>
                      </span>
                      <span className="font-mono text-slate-500 shrink-0 tabular-nums">
                        Kls {item.gradeLevel} · {item.semester}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                      {item.lkpdTitle}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                      {item.kdCode && <span className="font-mono text-slate-700">{item.kdCode}</span>}
                      {item.kdCode && <span>·</span>}
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {item.estimatedMinutes} mnt
                      </span>
                      {sourceBook && (
                        <>
                          <span>·</span>
                          <span className="truncate max-w-[140px]">{sourceBook.title}</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Printable Sheet */}
          {activeLkpd && (
            <section className="lg:col-span-8 space-y-4">
              {/* Sheet Action Toolbar */}
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeRubricInPrint}
                    onChange={(e) => setIncludeRubricInPrint(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-700"
                  />
                  <span>Sertakan Rubrik Penilaian saat cetak</span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={regenerating}
                    onClick={() => void handleRegenerateActive(activeLkpd)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
                    <span>{regenerating ? 'Menyusun...' : 'Susun Ulang AI'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(activeLkpd)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${activeTheme.solidButton}`}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak / PDF</span>
                  </button>

                  {confirmDeleteId === activeLkpd.id ? (
                    <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                      <button
                        type="button"
                        disabled={deletingId === activeLkpd.id}
                        onClick={() => void handleDelete(activeLkpd.id)}
                        className="px-2 py-0.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded disabled:opacity-50"
                      >
                        {deletingId === activeLkpd.id ? 'Menghapus...' : 'Ya, Hapus'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-1.5 py-0.5 text-xs text-slate-600 hover:text-slate-900"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeLkpd.id)}
                      aria-label="Hapus LKPD"
                      className="p-1.5 text-slate-500 hover:text-rose-600 bg-white border border-slate-300 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Printable Worksheet Document */}
              <article className="bg-white border border-slate-300 rounded-xl p-6 sm:p-8 space-y-6 print:border-0 print:rounded-none print:p-0">
                {/* Kop LKPD */}
                <header className={`border-b-2 pb-4 space-y-2 ${activeTheme.borderTint}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className={`inline-flex items-center gap-1.5 font-semibold ${activeTheme.subTextAccent}`}>
                      <span
                        className={`w-2.5 h-2.5 rounded-xs shrink-0 ${activeTheme.swatchBg}`}
                        aria-hidden="true"
                      />
                      <span>{activeLkpd.subject}</span>
                    </span>
                    <span className="font-mono text-slate-600">
                      {profile?.schoolName || 'Sekolah Menengah Pertama'} · T.A.{' '}
                      {profile?.academicYear || '2026/2027'}
                    </span>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                      Lembar Kerja Peserta Didik (LKPD)
                    </p>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                      {activeLkpd.lkpdTitle}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 pt-1">
                    <span className="font-semibold text-slate-800">
                      Kelas {activeLkpd.gradeLevel} · Semester {activeLkpd.semester}
                    </span>
                    {subjectUsesPaiElements(activeLkpd.subject) &&
                      activeLkpd.elementPai !== 'Umum' && (
                        <>
                          <span>·</span>
                          <span>Elemen: {activeLkpd.elementPai}</span>
                        </>
                      )}
                    {activeLkpd.kdCode && (
                      <>
                        <span>·</span>
                        <span className="font-mono font-semibold text-slate-800">
                          {activeLkpd.kdCode}
                        </span>
                      </>
                    )}
                    {activeLkpd.pageRange && (
                      <>
                        <span>·</span>
                        <span className="font-mono">{activeLkpd.pageRange}</span>
                      </>
                    )}
                    <span>·</span>
                    <span className="font-mono tabular-nums">
                      Alokasi Waktu: {activeLkpd.estimatedMinutes} menit
                    </span>
                  </div>
                </header>

                {/* Kotak Identitas Siswa */}
                <div className="border border-slate-300 rounded-lg p-4 bg-slate-50/50 print:bg-white">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-3">
                    Identitas Peserta Didik
                  </p>
                  <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs text-slate-800">
                    <div className="flex items-end gap-2">
                      <span className="w-24 shrink-0 font-medium">Nama / Klp</span>
                      <span>:</span>
                      <span className="flex-1 border-b border-dotted border-slate-400 pb-0.5" />
                    </div>
                    <div className="flex items-end gap-2">
                      <span className="w-24 shrink-0 font-medium">Kelas</span>
                      <span>:</span>
                      <span className="flex-1 border-b border-dotted border-slate-400 pb-0.5" />
                    </div>
                    <div className="flex items-end gap-2">
                      <span className="w-24 shrink-0 font-medium">No. Absen</span>
                      <span>:</span>
                      <span className="flex-1 border-b border-dotted border-slate-400 pb-0.5" />
                    </div>
                    <div className="flex items-end gap-2">
                      <span className="w-24 shrink-0 font-medium">Tanggal</span>
                      <span>:</span>
                      <span className="flex-1 border-b border-dotted border-slate-400 pb-0.5" />
                    </div>
                  </div>
                </div>

                {/* A. Materi Pokok, KD & IPK */}
                <div className="space-y-3 border border-slate-200 rounded-lg p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    A. Materi Pokok, Kompetensi Dasar &amp; Indikator Pencapaian Kompetensi
                  </h4>
                  <div className="space-y-2.5 text-xs sm:text-sm text-slate-800">
                    <div>
                      <span className="font-semibold text-slate-900">Materi Pokok: </span>
                      <span>{activeLkpd.topicTitle}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">
                        Kompetensi Dasar (KD) {activeLkpd.kdCode ? `(${activeLkpd.kdCode})` : ''}:
                      </p>
                      <p className="text-slate-700 whitespace-pre-line leading-relaxed mt-0.5">
                        {activeLkpd.competencyBasic}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">
                        Indikator Pencapaian Kompetensi (IPK):
                      </p>
                      <p className="text-slate-700 whitespace-pre-line leading-relaxed mt-0.5">
                        {activeLkpd.indicators}
                      </p>
                    </div>
                  </div>
                </div>

                {/* B. Tujuan Pembelajaran */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    B. Tujuan Pembelajaran
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {activeLkpd.learningObjectives}
                  </p>
                </div>

                {/* C. Alat, Bahan & Sumber */}
                {activeLkpd.toolsAndMaterials && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      C. Alat, Bahan &amp; Sumber Belajar
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                      {activeLkpd.toolsAndMaterials}
                    </p>
                  </div>
                )}

                {/* D. Petunjuk / Langkah Kerja */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {activeLkpd.toolsAndMaterials ? 'D.' : 'C.'} Petunjuk &amp; Langkah Kerja
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {activeLkpd.workSteps}
                  </p>
                </div>

                {/* E. Tugas, Aktivitas & Soal LKPD */}
                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    {activeLkpd.toolsAndMaterials ? 'E.' : 'D.'} Aktivitas &amp; Pertanyaan Siswa
                  </h4>
                  <div className="text-xs sm:text-sm text-slate-900 whitespace-pre-line leading-relaxed bg-slate-50/60 print:bg-white border border-slate-200 rounded-lg p-4">
                    {activeLkpd.activitiesAndQuestions}
                  </div>
                  <div className="hidden print:block border border-dashed border-slate-300 rounded-lg p-4 min-h-[140px]">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Lembar Jawaban Siswa:
                    </p>
                  </div>
                </div>

                {/* F. Rubrik Penilaian (Guru) */}
                <div
                  className={`space-y-2 border-t border-slate-200 pt-4 ${
                    includeRubricInPrint ? '' : 'no-print'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Rubrik &amp; Pedoman Penilaian (Guru)
                    </h4>
                    {!includeRubricInPrint && (
                      <span className="text-[11px] text-slate-400">
                        Disembunyikan saat mencetak lembar siswa
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                    {activeLkpd.assessmentRubric}
                  </p>
                </div>
              </article>
            </section>
          )}
        </div>
      )}

      {/* Modal 1: Generate from Curriculum Item */}
      {showPickerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Susun LKPD Otomatis dari Materi, KD &amp; IPK
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih salah satu bab/materi di bawah ini untuk langsung menyusun soal &amp; lembar kerja siswa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPickerModal(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Cari judul materi, kode KD, atau kelas..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
              {filteredCurriculumChoices.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Belum ada data di Materi, KD &amp; IPK. Silakan unggah buku ajar atau tambahkan materi terlebih dahulu.
                </div>
              ) : (
                filteredCurriculumChoices.map((curr) => {
                  const theme = getSubjectTheme(curr.subject, subjects);
                  const alreadyExists = lkpds.some(
                    (l) => l.curriculumItemId === curr.id || l.topicTitle === curr.topicTitle
                  );
                  const isBusy = generatingForId === curr.id;
                  return (
                    <div
                      key={curr.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className={`inline-flex items-center gap-1.5 font-semibold ${theme.subTextAccent}`}>
                            <span className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`} />
                            <span>{curr.subject}</span>
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-700 font-medium">
                            Kelas {curr.gradeLevel} · {curr.semester}
                          </span>
                          {curr.kdCode && (
                            <>
                              <span className="text-slate-400">·</span>
                              <span className="font-mono text-slate-700">{curr.kdCode}</span>
                            </>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{curr.topicTitle}</p>
                        {alreadyExists && (
                          <p className="text-[11px] text-emerald-700">
                            Sudah memiliki LKPD (klik untuk menyusun versi baru)
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={generatingForId !== null}
                        onClick={() => void handleGenerateFromCurriculum(curr)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${theme.solidButton}`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>{isBusy ? 'Menyusun...' : 'Buat LKPD'}</span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Edit / Manual Create LKPD */}
      {showEditor && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print">
          <form
            onSubmit={handleSaveEditor}
            className="bg-white rounded-xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingLkpd ? 'Ubah Isi LKPD Siswa' : 'Buat LKPD Siswa Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Mata Pelajaran *
                  </label>
                  <select
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {subjects.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kelas *</label>
                  <select
                    value={formGrade}
                    onChange={(e) => setFormGrade(e.target.value as '7' | '8' | '9')}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="7">Kelas VII (7)</option>
                    <option value="8">Kelas VIII (8)</option>
                    <option value="9">Kelas IX (9)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Semester *</label>
                  <select
                    value={formSemester}
                    onChange={(e) => setFormSemester(e.target.value as 'Ganjil' | 'Genap')}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>

                {editorUsesElements && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Elemen PAI
                    </label>
                    <select
                      value={formElement === 'Umum' ? "Al-Qur'an dan Hadis" : formElement}
                      onChange={(e) => setFormElement(e.target.value as ElementPai)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {PAI_ELEMENTS.map((el) => (
                        <option key={el} value={el}>
                          {el}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kode KD</label>
                  <input
                    type="text"
                    maxLength={30}
                    value={formKdCode}
                    onChange={(e) => setFormKdCode(e.target.value)}
                    placeholder="3.1 / 4.1"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Waktu (Menit) *
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={240}
                    required
                    value={formMinutes}
                    onChange={(e) => setFormMinutes(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Judul Lembar Kerja (LKPD) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={180}
                    value={formLkpdTitle}
                    onChange={(e) => setFormLkpdTitle(e.target.value)}
                    placeholder="LKPD Bab 1: ..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Materi Pokok *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={formTopicTitle}
                    onChange={(e) => setFormTopicTitle(e.target.value)}
                    placeholder="Judul bab atau materi pokok"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kompetensi Dasar (KD) *
                </label>
                <textarea
                  rows={2}
                  required
                  maxLength={800}
                  value={formCompetencyBasic}
                  onChange={(e) => setFormCompetencyBasic(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Indikator Pencapaian Kompetensi (IPK) *
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={1500}
                  value={formIndicators}
                  onChange={(e) => setFormIndicators(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tujuan Pembelajaran *
                </label>
                <textarea
                  rows={2}
                  required
                  maxLength={1200}
                  value={formObjectives}
                  onChange={(e) => setFormObjectives(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Alat &amp; Bahan (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={formTools}
                    onChange={(e) => setFormTools(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Langkah Kerja Siswa *
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={1800}
                    value={formSteps}
                    onChange={(e) => setFormSteps(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Aktivitas &amp; Pertanyaan LKPD *
                </label>
                <textarea
                  rows={6}
                  required
                  maxLength={4500}
                  value={formActivities}
                  onChange={(e) => setFormActivities(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Rubrik &amp; Pedoman Penilaian *
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={1800}
                  value={formRubric}
                  onChange={(e) => setFormRubric(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-end gap-3 bg-slate-50">
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors disabled:opacity-60 ${editorTheme.solidButton}`}
              >
                {saving ? 'Menyimpan...' : 'Simpan LKPD'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
