import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { downloadCsv } from '../lib/csvExport';
import { compareCurriculumOrder } from '../lib/curriculumHelpers';
import { auth } from '../lib/firebase';
import {
  deleteCurriculumItem,
  saveCurriculumItem,
  saveCurriculumItemsBulk,
  saveLkpd,
} from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import { buildStarterBank } from './curriculum-bank/starterBank';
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
  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [filterGrade, setFilterGrade] = useState<'all' | '7' | '8' | '9'>('all');
  const [filterSemester, setFilterSemester] = useState<'all' | 'Ganjil' | 'Genap'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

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

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return curriculumItems
      .filter((item) => {
        const itemSubj = item.subject || subjects[0];
        if (filterSubject !== 'all' && itemSubj !== filterSubject) return false;
        if (filterGrade !== 'all' && item.gradeLevel !== filterGrade) return false;
        if (filterSemester !== 'all' && item.semester !== filterSemester) return false;
        if (q) {
          const hay = `${item.kdCode || ''} ${item.topicTitle} ${item.competencyBasic} ${item.indicators} ${item.subMaterials || ''} ${item.elementPai}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(compareCurriculumOrder);
  }, [curriculumItems, filterSubject, filterGrade, filterSemester, searchQuery, subjects]);

  const totalJp = useMemo(() => {
    return filteredItems.reduce((sum, item) => sum + (item.allocationJp || 0), 0);
  }, [filteredItems]);

  const openNewForm = () => {
    const initialSubj = filterSubject !== 'all' ? filterSubject : subjects[0] || '';
    setEditing(null);
    setSubject(initialSubj);
    setGradeLevel(filterGrade !== 'all' ? filterGrade : '7');
    setSemester(filterSemester !== 'all' ? filterSemester : profile?.semester || 'Ganjil');
    setElementPai(subjectUsesPaiElements(initialSubj) ? "Al-Qur'an dan Hadis" : 'Umum');
    setKdCode('');
    setAllocationJp('6');
    setTopicTitle('');
    setCompetencyBasic('');
    setIndicators('');
    setSubMaterials('');
    setShowForm(true);
  };

  const openEditForm = (item: CurriculumItem) => {
    setEditing(item);
    setSubject(item.subject || subjects[0] || '');
    setGradeLevel(item.gradeLevel);
    setSemester(item.semester);
    setElementPai(item.elementPai);
    setKdCode(item.kdCode || '');
    setAllocationJp(String(item.allocationJp || 6));
    setTopicTitle(item.topicTitle);
    setCompetencyBasic(item.competencyBasic);
    setIndicators(item.indicators);
    setSubMaterials(item.subMaterials || '');
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitle.trim() || !competencyBasic.trim() || !indicators.trim()) return;
    const usesElements = subjectUsesPaiElements(subject || subjects[0]);
    setSaving(true);
    setFeedback(null);
    try {
      await saveCurriculumItem(
        uid,
        {
          subject: subject || subjects[0],
          gradeLevel,
          semester,
          elementPai: usesElements
            ? elementPai === 'Umum'
              ? "Al-Qur'an dan Hadis"
              : elementPai
            : 'Umum',
          kdCode: kdCode.trim(),
          topicTitle: topicTitle.trim(),
          competencyBasic: competencyBasic.trim(),
          indicators: indicators.trim(),
          subMaterials: subMaterials.trim(),
          allocationJp: Math.max(1, Math.min(60, Number(allocationJp) || 6)),
        },
        editing?.id
      );
      await onRefreshAll();
      setShowForm(false);
      setFeedback(
        editing
          ? 'Data Materi, KD, dan IPK berhasil diperbarui.'
          : 'Data Materi, KD, dan IPK baru berhasil ditambahkan.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSeedExamples = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      const starter = buildStarterBank(subjects);
      await saveCurriculumItemsBulk(uid, starter);
      await onRefreshAll();
      setFeedback(`${starter.length} contoh perangkat Materi, KD & IPK berhasil dimuat.`);
    } finally {
      setSeeding(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await deleteCurriculumItem(id);
      await onRefreshAll();
    } finally {
      setDeletingId(null);
    }
  };

  const findLinkedLkpd = (item: CurriculumItem): LkpdWorksheet | undefined => {
    return (
      lkpds.find((l) => l.curriculumItemId === item.id) ||
      lkpds.find(
        (l) =>
          l.topicTitle === item.topicTitle &&
          l.gradeLevel === item.gradeLevel &&
          l.subject === (item.subject || subjects[0])
      )
    );
  };

  const handleOpenOrGenerateLkpd = async (item: CurriculumItem) => {
    const existing = findLinkedLkpd(item);
    if (existing) {
      onOpenLkpd({ lkpdId: existing.id, bookId: existing.bookId || undefined });
      return;
    }
    if (generatingLkpdId) return;
    setGeneratingLkpdId(item.id);
    setFeedback(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        setFeedback('Sesi login tidak aktif. Silakan masuk ulang.');
        return;
      }
      const res = await fetch('/api/lkpd/generate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: item.subject || subjects[0],
          gradeLevel: item.gradeLevel,
          semester: item.semester,
          elementPai: item.elementPai,
          kdCode: item.kdCode,
          topicTitle: item.topicTitle,
          competencyBasic: item.competencyBasic,
          indicators: item.indicators,
          subMaterials: item.subMaterials,
          allocationJp: item.allocationJp,
          pageRange: item.pageRange,
          bookId: item.bookId,
        }),
      });
      const data = (await res.json()) as {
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
      };
      if (!res.ok || !data.lkpd) {
        setFeedback(data.error || 'Gagal menyusun LKPD.');
        return;
      }
      const newId = await saveLkpd(uid, {
        subject: item.subject || subjects[0],
        gradeLevel: item.gradeLevel,
        semester: item.semester,
        elementPai: item.elementPai,
        kdCode: item.kdCode || '',
        topicTitle: item.topicTitle,
        lkpdTitle: data.lkpd.lkpdTitle,
        competencyBasic: item.competencyBasic,
        indicators: item.indicators,
        learningObjectives: data.lkpd.learningObjectives,
        toolsAndMaterials: data.lkpd.toolsAndMaterials,
        workSteps: data.lkpd.workSteps,
        activitiesAndQuestions: data.lkpd.activitiesAndQuestions,
        assessmentRubric: data.lkpd.assessmentRubric,
        estimatedMinutes: data.lkpd.estimatedMinutes,
        bookId: item.bookId || '',
        curriculumItemId: item.id,
        pageRange: item.pageRange || '',
      });
      await onRefreshAll();
      onOpenLkpd({ lkpdId: newId, bookId: item.bookId || undefined });
    } finally {
      setGeneratingLkpdId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Mata Pelajaran',
      'Kelas',
      'Semester',
      'Elemen',
      'Kode KD/CP',
      'Alokasi (JP)',
      'Materi Pokok',
      'Sub-Materi',
      'Kompetensi Dasar (KD)',
      'Indikator Pencapaian Kompetensi (IPK)',
    ];
    const rows = filteredItems.map((item) => [
      item.subject,
      `Kelas ${item.gradeLevel}`,
      item.semester,
      subjectUsesPaiElements(item.subject) && item.elementPai !== 'Umum' ? item.elementPai : '-',
      item.kdCode || '',
      item.allocationJp,
      item.topicTitle,
      item.subMaterials || '',
      item.competencyBasic,
      item.indicators,
    ]);
    downloadCsv('Bank_Materi_KD_IPK.csv', headers, rows);
  };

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
