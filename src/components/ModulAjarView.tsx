import { GenerateModulModal } from './modul-ajar/GenerateModulModal';
import { ModulEditorModal } from './modul-ajar/ModulEditorModal';
import { useModulEditor } from './modul-ajar/useModulEditor';
import { useModulGeneration } from './modul-ajar/useModulGeneration';
import { MissingModulsBanner } from './modul-ajar/MissingModulsBanner';
import { ModulAjarHeader } from './modul-ajar/ModulAjarHeader';
import { ModulFeedbackBanner } from './modul-ajar/ModulFeedbackBanner';
import { ModulFilterToolbar } from './modul-ajar/ModulFilterToolbar';
import { ModulMasterDetail } from './modul-ajar/ModulMasterDetail';
import { useModulLibrary } from './modul-ajar/useModulLibrary';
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







  const {
    activeModul,
    booksMissingModuls,
    confirmDeleteId,
    deletingId,
    feedback,
    filterBookId,
    filterGrade,
    filterSemester,
    filterSubject,
    filteredModuls,
    filteredPickerChapters,
    handleDelete,
    pickerSearch,
    searchQuery,
    setConfirmDeleteId,
    setFeedback,
    setFilterBookId,
    setFilterGrade,
    setFilterSemester,
    setFilterSubject,
    setPickerSearch,
    setSearchQuery,
    setSelectedId,
    setShowPickerModal,
    showPickerModal,
    textbookById,
  } = useModulLibrary({
    curriculumItems,
    initialFilterBookId,
    initialSelectedModulId,
    modulAjars,
    onRefreshAll,
    textbooks,
  });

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


  const activeBook = activeModul?.bookId ? textbookById.get(activeModul.bookId) : undefined;
  const activeTheme = activeModul
    ? getSubjectTheme(activeModul.subject, subjects)
    : getSubjectTheme(subjects[0] || '', subjects);

  return (
    <div className="space-y-6">
      {/* Header (Hidden when printing) */}
      <ModulAjarHeader
        filterBookId={filterBookId}
        filterSubject={filterSubject}
        filteredModuls={filteredModuls}
        openManualCreate={openManualCreate}
        profile={profile}
        setShowPickerModal={setShowPickerModal}
        textbookById={textbookById}
      />

      {/* Auto-detect books missing Modul Ajar */}
      {booksMissingModuls.length > 0 && (
        <MissingModulsBanner
          booksMissingModuls={booksMissingModuls}
          generatingBookId={generatingBookId}
          handleGenerateAllForBook={handleGenerateAllForBook}
        />
      )}

      {/* Feedback Banner */}
      {feedback && (
        <ModulFeedbackBanner
          feedback={feedback}
          setFeedback={setFeedback}
        />
      )}

      {/* Filter Toolbar */}
      <ModulFilterToolbar
        filterBookId={filterBookId}
        filterGrade={filterGrade}
        filterSemester={filterSemester}
        filterSubject={filterSubject}
        filteredModuls={filteredModuls}
        onClearExternalFilter={onClearExternalFilter}
        searchQuery={searchQuery}
        setFilterBookId={setFilterBookId}
        setFilterGrade={setFilterGrade}
        setFilterSemester={setFilterSemester}
        setFilterSubject={setFilterSubject}
        setSearchQuery={setSearchQuery}
        subjects={subjects}
        textbooks={textbooks}
      />

      {/* Main Master-Detail Content */}
      <ModulMasterDetail
        activeBook={activeBook}
        activeModul={activeModul}
        activeTheme={activeTheme}
        confirmDeleteId={confirmDeleteId}
        curriculumItems={curriculumItems}
        deletingId={deletingId}
        filteredModuls={filteredModuls}
        handleDelete={handleDelete}
        handleRegenerateActive={handleRegenerateActive}
        modulAjars={modulAjars}
        onNavigateToBooks={onNavigateToBooks}
        openEditModal={openEditModal}
        profile={profile}
        regenerating={regenerating}
        setConfirmDeleteId={setConfirmDeleteId}
        setSelectedId={setSelectedId}
        setShowPickerModal={setShowPickerModal}
        subjects={subjects}
        textbookById={textbookById}
      />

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
