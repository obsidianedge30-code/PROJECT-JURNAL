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


import { ModulModals } from './modul-ajar/ModulModals';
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







const library = useModulLibrary({
    curriculumItems,
    initialFilterBookId,
    initialSelectedModulId,
    modulAjars,
    onRefreshAll,
    textbooks,
});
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
  handleDelete,
  searchQuery,
  setConfirmDeleteId,
  setFeedback,
  setFilterBookId,
  setFilterGrade,
  setFilterSemester,
  setFilterSubject,
  setSearchQuery,
  setSelectedId,
  setShowPickerModal,
  textbookById,
} = library;

const generation = useModulGeneration({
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
  generatingBookId,
  handleGenerateAllForBook,
  handleRegenerateActive,
  regenerating,
} = generation;

const editor = useModulEditor({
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
const {
  openEditModal,
  openManualCreate,
} = editor;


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

      <ModulModals
        generation={generation}
        editor={editor}
        textbookById={textbookById}
        library={library}
        subjects={subjects}
      />
    </div>
  );
}
