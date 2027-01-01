import { getSubjectTheme } from '../lib/subjectTheme';
import { LkpdEmptyState } from './lkpd/LkpdEmptyState';
import { LkpdFeedbackBanner } from './lkpd/LkpdFeedbackBanner';
import { LkpdFilterBar } from './lkpd/LkpdFilterBar';
import { LkpdHeader } from './lkpd/LkpdHeader';
import { LkpdList } from './lkpd/LkpdList';
import { LkpdSheetPreview } from './lkpd/LkpdSheetPreview';
import { useLkpdEditor } from './lkpd/useLkpdEditor';
import { useLkpdLibrary } from './lkpd/useLkpdLibrary';
import { subjectUsesPaiElements, type CurriculumItem, type LkpdWorksheet, type TeacherProfile, type Textbook } from '../types/pai';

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


import { LkpdModals } from './lkpd/LkpdModals';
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

  // Edit / Create Manual Modal


  const {
    activeLkpd,
    confirmDeleteId,
    deletingId,
    feedback,
    filterBookId,
    filterGrade,
    filterSemester,
    filterSubject,
    filteredLkpds,
    handleDelete,
    includeRubricInPrint,
    searchQuery,
    setConfirmDeleteId,
    setFeedback,
    setFilterBookId,
    setFilterGrade,
    setFilterSemester,
    setFilterSubject,
    setIncludeRubricInPrint,
    setSearchQuery,
    setSelectedId,
    textbookById,
  } = useLkpdLibrary({
    initialFilterBookId,
    initialSelectedLkpdId,
    lkpds,
    onRefreshAll,
    textbooks,
  });


const editor = useLkpdEditor({
    curriculumItems,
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
  formSubject,
  handleRegenerateActive,
  openEditModal,
  openManualCreate,
  regenerating,
  setPickerSearch,
  setShowPickerModal,
} = editor;


  const activeTheme = activeLkpd
    ? getSubjectTheme(activeLkpd.subject, subjects)
    : getSubjectTheme(subjects[0], subjects);
  const editorTheme = getSubjectTheme(formSubject || subjects[0], subjects);
  const editorUsesElements = subjectUsesPaiElements(formSubject || subjects[0]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <LkpdHeader
        openManualCreate={openManualCreate}
        setPickerSearch={setPickerSearch}
        setShowPickerModal={setShowPickerModal}
      />

      {/* Feedback */}
      <LkpdFeedbackBanner
        feedback={feedback}
      />

      {/* Filter Bar */}
      <LkpdFilterBar
        filterBookId={filterBookId}
        filterGrade={filterGrade}
        filterSemester={filterSemester}
        filterSubject={filterSubject}
        filteredLkpds={filteredLkpds}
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

      {/* Empty State or Master-Detail Printable Workspace */}
      {filteredLkpds.length === 0 ? (
        <LkpdEmptyState
          curriculumItems={curriculumItems}
          lkpds={lkpds}
          onNavigateToBooks={onNavigateToBooks}
          setShowPickerModal={setShowPickerModal}
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Master List */}
          <LkpdList
            activeLkpd={activeLkpd}
            filteredLkpds={filteredLkpds}
            setSelectedId={setSelectedId}
            subjects={subjects}
            textbookById={textbookById}
          />

          {/* Right Printable Sheet */}
          {activeLkpd && (
            <LkpdSheetPreview
              activeLkpd={activeLkpd}
              activeTheme={activeTheme}
              confirmDeleteId={confirmDeleteId}
              deletingId={deletingId}
              handleDelete={handleDelete}
              handleRegenerateActive={handleRegenerateActive}
              includeRubricInPrint={includeRubricInPrint}
              openEditModal={openEditModal}
              profile={profile}
              regenerating={regenerating}
              setConfirmDeleteId={setConfirmDeleteId}
              setIncludeRubricInPrint={setIncludeRubricInPrint}
            />
          )}
        </div>
      )}

      <LkpdModals
        editor={editor}
        subjects={subjects}
        lkpds={lkpds}
        editorTheme={editorTheme}
        editorUsesElements={editorUsesElements}
      />
    </div>
  );
}
