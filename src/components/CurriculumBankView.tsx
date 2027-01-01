import { useState } from 'react';
import { getSubjectTheme } from '../lib/subjectTheme';
import { CurriculumCardsView } from './curriculum-bank/CurriculumCardsView';
import { CurriculumEmptyState } from './curriculum-bank/CurriculumEmptyState';
import { CurriculumFeedbackBanner } from './curriculum-bank/CurriculumFeedbackBanner';
import { CurriculumFilterBar } from './curriculum-bank/CurriculumFilterBar';
import { CurriculumForm } from './curriculum-bank/CurriculumForm';
import { CurriculumHeader } from './curriculum-bank/CurriculumHeader';
import { CurriculumPrintKop } from './curriculum-bank/CurriculumPrintKop';
import { CurriculumTableView } from './curriculum-bank/CurriculumTableView';
import { subjectUsesPaiElements, type CurriculumItem, type ElementPai, type LkpdWorksheet, type TeacherProfile } from '../types/pai';

interface CurriculumBankViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  curriculumItems: CurriculumItem[];
  lkpds: LkpdWorksheet[];
  onRefreshAll: () => Promise<void>;
  onUseInJournal: (item: CurriculumItem) => void;
  onOpenLkpd: (options: { lkpdId: string; bookId?: string }) => void;
}


import { useCurriculumFilters } from './curriculum-bank/useCurriculumFilters';
import { useCurriculumFormActions } from './curriculum-bank/useCurriculumFormActions';
import { useCurriculumItemActions } from './curriculum-bank/useCurriculumItemActions';
import { useCurriculumLkpdLink } from './curriculum-bank/useCurriculumLkpdLink';

export function CurriculumBankView({
  uid,
  profile,
  subjects,
  curriculumItems,
  lkpds,
  onRefreshAll,
  onUseInJournal,
  onOpenLkpd,
}: CurriculumBankViewProps) {
  const filters = useCurriculumFilters({ curriculumItems, subjects });

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CurriculumItem | null>(null);
  const [subject, setSubject] = useState(subjects[0] || '');
  const [gradeLevel, setGradeLevel] = useState<'7' | '8' | '9'>('7');
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [elementPai, setElementPai] = useState<ElementPai>("Al-Qur'an dan Hadis");
  const [kdCode, setKdCode] = useState('');
  const [allocationJp, setAllocationJp] = useState('6');
  const [topicTitle, setTopicTitle] = useState('');
  const [competencyBasic, setCompetencyBasic] = useState('');
  const [indicators, setIndicators] = useState('');
  const [subMaterials, setSubMaterials] = useState('');

  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [generatingLkpdId, setGeneratingLkpdId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);


  const formActions = useCurriculumFormActions({
    uid, subjects, profile,
    filterSubject: filters.filterSubject, filterGrade: filters.filterGrade, filterSemester: filters.filterSemester,
    onRefreshAll, subject, gradeLevel, semester, elementPai, kdCode, allocationJp, topicTitle, competencyBasic, indicators, subMaterials, editing,
    setShowForm, setEditing, setSubject, setGradeLevel, setSemester, setElementPai, setKdCode, setAllocationJp, setTopicTitle, setCompetencyBasic, setIndicators, setSubMaterials, setSaving, setFeedback,
  });

  const itemActions = useCurriculumItemActions({ uid, subjects, onRefreshAll, deletingId, setSeeding, setDeletingId, setFeedback });

  const lkpdLink = useCurriculumLkpdLink({ uid, subjects, lkpds, filteredItems: filters.filteredItems, onRefreshAll, onOpenLkpd, generatingLkpdId, setGeneratingLkpdId, setFeedback });

  const {
    filterSubject, setFilterSubject, filterGrade, setFilterGrade, filterSemester, setFilterSemester,
    searchQuery, setSearchQuery, viewMode, setViewMode, filteredItems, totalJp,
  } = filters;
  const { openNewForm, openEditForm, handleSave } = formActions;
  const { handleSeedExamples, handleDelete } = itemActions;
  const { findLinkedLkpd, handleOpenOrGenerateLkpd, handleExportCsv } = lkpdLink;

  const formTheme = getSubjectTheme(subject, subjects);
  const formUsesElements = subjectUsesPaiElements(subject);

  return (
    <div className="space-y-6">
      {/* Header */}
      <CurriculumHeader
        curriculumItems={curriculumItems}
        filteredItems={filteredItems}
        handleExportCsv={handleExportCsv}
        handleSeedExamples={handleSeedExamples}
        openNewForm={openNewForm}
        seeding={seeding}
      />

      {/* Feedback Banner */}
      <CurriculumFeedbackBanner
        feedback={feedback}
      />

      {/* Contrasting Subject Filter Bar + Grade/Semester/Search */}
      <CurriculumFilterBar
        filterGrade={filterGrade}
        filterSemester={filterSemester}
        filterSubject={filterSubject}
        filteredItems={filteredItems}
        searchQuery={searchQuery}
        setFilterGrade={setFilterGrade}
        setFilterSemester={setFilterSemester}
        setFilterSubject={setFilterSubject}
        setSearchQuery={setSearchQuery}
        setViewMode={setViewMode}
        subjects={subjects}
        totalJp={totalJp}
        viewMode={viewMode}
      />

      {/* Add / Edit Form */}
      {showForm && (
        <CurriculumForm
          allocationJp={allocationJp}
          competencyBasic={competencyBasic}
          editing={editing}
          elementPai={elementPai}
          formTheme={formTheme}
          formUsesElements={formUsesElements}
          gradeLevel={gradeLevel}
          handleSave={handleSave}
          indicators={indicators}
          kdCode={kdCode}
          saving={saving}
          semester={semester}
          setAllocationJp={setAllocationJp}
          setCompetencyBasic={setCompetencyBasic}
          setElementPai={setElementPai}
          setGradeLevel={setGradeLevel}
          setIndicators={setIndicators}
          setKdCode={setKdCode}
          setSemester={setSemester}
          setShowForm={setShowForm}
          setSubMaterials={setSubMaterials}
          setSubject={setSubject}
          setTopicTitle={setTopicTitle}
          subMaterials={subMaterials}
          subject={subject}
          subjects={subjects}
          topicTitle={topicTitle}
        />
      )}

      {/* Print Kop */}
      <CurriculumPrintKop
        profile={profile}
      />

      {/* Empty State */}
      {filteredItems.length === 0 ? (
        <CurriculumEmptyState
          curriculumItems={curriculumItems}
          handleSeedExamples={handleSeedExamples}
          openNewForm={openNewForm}
          seeding={seeding}
        />
      ) : viewMode === 'cards' ? (
        /* Structured 3-Box Cards View */
        <CurriculumCardsView
          deletingId={deletingId}
          filteredItems={filteredItems}
          findLinkedLkpd={findLinkedLkpd}
          generatingLkpdId={generatingLkpdId}
          handleDelete={handleDelete}
          handleOpenOrGenerateLkpd={handleOpenOrGenerateLkpd}
          onUseInJournal={onUseInJournal}
          openEditForm={openEditForm}
          subjects={subjects}
        />
      ) : (
        /* Compact Matrix Table View */
        <CurriculumTableView
          deletingId={deletingId}
          filteredItems={filteredItems}
          findLinkedLkpd={findLinkedLkpd}
          generatingLkpdId={generatingLkpdId}
          handleDelete={handleDelete}
          handleOpenOrGenerateLkpd={handleOpenOrGenerateLkpd}
          onUseInJournal={onUseInJournal}
          openEditForm={openEditForm}
          subjects={subjects}
        />
      )}
    </div>
  );
}
