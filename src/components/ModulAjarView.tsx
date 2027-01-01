import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  FileDown,
  Layers,
  Loader2,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { deleteModulAjar } from '../lib/firestoreService';
import { downloadBulkModulsAsWord } from '../lib/modulExport';
import { GenerateModulModal } from './modul-ajar/GenerateModulModal';
import { ModulAjarPreview } from './modul-ajar/ModulAjarPreview';
import { ModulChapterList } from './modul-ajar/ModulChapterList';
import { ModulEditorModal } from './modul-ajar/ModulEditorModal';
import { useModulEditor } from './modul-ajar/useModulEditor';
import { useModulGeneration } from './modul-ajar/useModulGeneration';
import { getSubjectTheme } from '../lib/subjectTheme';
import { type CurriculumItem, type ModulAjar, type TeacherProfile, type Textbook } from '../types/pai';

interface ModulAjarViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  modulAjars: ModulAjar[];
  curriculumItems: CurriculumItem[];
  textbooks: Textbook[];
  initialSelectedModulId?: string;
  initialFilterBookId?: string;
  onClearExternalFilter?: () => void;
  onRefreshAll: () => Promise<void>;
  onNavigateToBooks: () => void;
}


export function ModulAjarView({
  uid,
  profile,
  subjects,
  modulAjars,
  curriculumItems,
  textbooks,
  initialSelectedModulId,
  initialFilterBookId,
  onClearExternalFilter,
  onRefreshAll,
  onNavigateToBooks,
}: ModulAjarViewProps) {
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

  const {
    generatingBookId,
    generatingForId,
    handleGenerateAllForBook,
    handleGenerateFromCurriculum,
    handleRegenerateActive,
    regenerating,
  } = useModulGeneration({
    activeModul,
    curriculumItems,
    onRefreshAll,
    setFeedback,
    setFilterBookId,
    setSelectedId,
    setShowPickerModal,
    textbookById,
    uid,
  });

  const {
    editingModul,
    formAsesmen,
    formBahanBacaan,
    formCp,
    formDaftarPustaka,
    formElement,
    formGlosarium,
    formGrade,
    formJp,
    formKdCode,
    formKegiatan,
    formKompetensiAwal,
    formMeetings,
    formModuleTitle,
    formPemahaman,
    formPemantik,
    formPengayaan,
    formProfilPelajar,
    formRefleksi,
    formSaranaPrasarana,
    formSemester,
    formSubject,
    formTujuan,
    formTopicTitle,
    handleSaveEditor,
    openEditModal,
    openManualCreate,
    saving,
    setFormAsesmen,
    setFormBahanBacaan,
    setFormCp,
    setFormDaftarPustaka,
    setFormElement,
    setFormGlosarium,
    setFormGrade,
    setFormJp,
    setFormKdCode,
    setFormKegiatan,
    setFormKompetensiAwal,
    setFormMeetings,
    setFormModuleTitle,
    setFormPemahaman,
    setFormPemantik,
    setFormPengayaan,
    setFormProfilPelajar,
    setFormRefleksi,
    setFormSaranaPrasarana,
    setFormSemester,
    setFormSubject,
    setFormTujuan,
    setFormTopicTitle,
    setShowEditor,
    showEditor,
  } = useModulEditor({
    filterGrade,
    filterSemester,
    filterSubject,
    onRefreshAll,
    profile,
    setFeedback,
    setSelectedId,
    subjects,
    uid,
  });

  const booksMissingModuls = useMemo(() => {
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

  const activeBook = activeModul?.bookId ? textbookById.get(activeModul.bookId) : undefined;
  const activeTheme = activeModul
    ? getSubjectTheme(activeModul.subject, subjects)
    : getSubjectTheme(subjects[0] || '', subjects);

  return (
    <div className="space-y-6">
      {/* Header (Hidden when printing) */}
      <div className="print:hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Ruang Modul Ajar (Kurikulum Merdeka Fase D)
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Modul ajar lengkap otomatis tersusun dari setiap bab buku ajar yang diunggah, siap edit, cetak PDF, atau unduh ke Microsoft Word (.doc).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          {filteredModuls.length > 1 && (
            <button
              type="button"
              onClick={() =>
                downloadBulkModulsAsWord(
                  filteredModuls,
                  filterBookId !== 'all'
                    ? textbookById.get(filterBookId)?.title || 'Buku_Ajar'
                    : filterSubject !== 'all'
                      ? filterSubject
                      : 'Semua_Bab',
                  profile,
                  textbookById
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Unduh Semua ({filteredModuls.length} Bab) Word</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPickerModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Buat dari Materi / Buku</span>
          </button>
          <button
            type="button"
            onClick={openManualCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tulis Manual</span>
          </button>
        </div>
      </div>

      {/* Auto-detect books missing Modul Ajar */}
      {booksMissingModuls.length > 0 && (
        <div className="print:hidden bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-indigo-950">
                Buku Ajar Siap Dibuatkan Modul Ajar Lengkap Secara Otomatis
              </p>
              <p className="text-xs text-indigo-800 mt-0.5">
                Ditemukan buku ajar yang babnya belum memiliki Modul Ajar. Klik untuk langsung menyusun semua bab dalam 1 klik:
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {booksMissingModuls.map(({ book, missingChapters }) => (
              <button
                key={book.id}
                type="button"
                disabled={!!generatingBookId}
                onClick={() => void handleGenerateAllForBook(book, missingChapters)}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-indigo-900 bg-white border border-indigo-300 hover:bg-indigo-100 rounded-lg transition-colors disabled:opacity-50"
              >
                {generatingBookId === book.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-indigo-700" />
                )}
                <span>
                  {generatingBookId === book.id
                    ? `Menyusun ${missingChapters.length} bab...`
                    : `Buat ${missingChapters.length} Modul: ${book.title}`}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`print:hidden p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-500 hover:text-slate-800 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="print:hidden bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterSubject('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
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
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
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

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari bab atau judul modul..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value as 'all' | '7' | '8' | '9')}
              aria-label="Filter Jenjang Kelas"
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Semua Kelas</option>
              <option value="7">Kelas VII (7)</option>
              <option value="8">Kelas VIII (8)</option>
              <option value="9">Kelas IX (9)</option>
            </select>

            <select
              value={filterSemester}
              onChange={(e) => setFilterSemester(e.target.value as 'all' | 'Ganjil' | 'Genap')}
              aria-label="Filter Semester"
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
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
                aria-label="Filter Sumber Buku"
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700 max-w-[220px]"
              >
                <option value="all">Semua Sumber Buku</option>
                {textbooks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {filteredModuls.length} Modul Ajar
          </span>
        </div>
      </div>

      {/* Main Master-Detail Content */}
      {filteredModuls.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Layers className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800">
              {modulAjars.length === 0
                ? 'Belum ada Modul Ajar tersimpan'
                : 'Tidak ada Modul Ajar yang sesuai dengan filter'}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Unggah buku ajar di menu Buku &amp; Bahan Ajar agar seluruh bab otomatis dibuatkan Modul Ajar lengkap siap unduh, atau buat langsung dari daftar materi yang sudah ada.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={onNavigateToBooks}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Unggah Buku Ajar</span>
            </button>
            {curriculumItems.length > 0 && (
              <button
                type="button"
                onClick={() => setShowPickerModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Susun dari Materi Tersedia</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Chapter List */}
          <ModulChapterList
            activeModul={activeModul}
            filteredModuls={filteredModuls}
            setSelectedId={setSelectedId}
            subjects={subjects}
            textbookById={textbookById}
          />

          {/* Right Modul Ajar Document Preview */}
          {activeModul && (
            <ModulAjarPreview
              activeBook={activeBook}
              activeModul={activeModul}
              activeTheme={activeTheme}
              confirmDeleteId={confirmDeleteId}
              deletingId={deletingId}
              handleDelete={handleDelete}
              handleRegenerateActive={handleRegenerateActive}
              openEditModal={openEditModal}
              profile={profile}
              regenerating={regenerating}
              setConfirmDeleteId={setConfirmDeleteId}
            />
          )}
        </div>
      )}

      {/* Modal: Generate from Curriculum / Book */}
      {showPickerModal && (
        <GenerateModulModal
          filteredPickerChapters={filteredPickerChapters}
          generatingForId={generatingForId}
          handleGenerateFromCurriculum={handleGenerateFromCurriculum}
          pickerSearch={pickerSearch}
          setPickerSearch={setPickerSearch}
          setShowPickerModal={setShowPickerModal}
          textbookById={textbookById}
        />
      )}

      {/* Modal: Manual Create / Full Edit */}
      {showEditor && (
        <ModulEditorModal
          editingModul={editingModul}
          formAsesmen={formAsesmen}
          formBahanBacaan={formBahanBacaan}
          formCp={formCp}
          formDaftarPustaka={formDaftarPustaka}
          formElement={formElement}
          formGlosarium={formGlosarium}
          formGrade={formGrade}
          formJp={formJp}
          formKdCode={formKdCode}
          formKegiatan={formKegiatan}
          formKompetensiAwal={formKompetensiAwal}
          formMeetings={formMeetings}
          formModuleTitle={formModuleTitle}
          formPemahaman={formPemahaman}
          formPemantik={formPemantik}
          formPengayaan={formPengayaan}
          formProfilPelajar={formProfilPelajar}
          formRefleksi={formRefleksi}
          formSaranaPrasarana={formSaranaPrasarana}
          formSemester={formSemester}
          formSubject={formSubject}
          formTopicTitle={formTopicTitle}
          formTujuan={formTujuan}
          handleSaveEditor={handleSaveEditor}
          saving={saving}
          setFormAsesmen={setFormAsesmen}
          setFormBahanBacaan={setFormBahanBacaan}
          setFormCp={setFormCp}
          setFormDaftarPustaka={setFormDaftarPustaka}
          setFormElement={setFormElement}
          setFormGlosarium={setFormGlosarium}
          setFormGrade={setFormGrade}
          setFormJp={setFormJp}
          setFormKdCode={setFormKdCode}
          setFormKegiatan={setFormKegiatan}
          setFormKompetensiAwal={setFormKompetensiAwal}
          setFormMeetings={setFormMeetings}
          setFormModuleTitle={setFormModuleTitle}
          setFormPemahaman={setFormPemahaman}
          setFormPemantik={setFormPemantik}
          setFormPengayaan={setFormPengayaan}
          setFormProfilPelajar={setFormProfilPelajar}
          setFormRefleksi={setFormRefleksi}
          setFormSaranaPrasarana={setFormSaranaPrasarana}
          setFormSemester={setFormSemester}
          setFormSubject={setFormSubject}
          setFormTopicTitle={setFormTopicTitle}
          setFormTujuan={setFormTujuan}
          setShowEditor={setShowEditor}
          subjects={subjects}
        />
      )}
    </div>
  );
}
