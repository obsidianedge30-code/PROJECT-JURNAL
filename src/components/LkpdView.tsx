import { useEffect, useMemo, useState } from 'react';
import { auth } from '../lib/firebase';
import { deleteLkpd, saveLkpd } from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import { GenerateLkpdModal } from './lkpd/GenerateLkpdModal';
import { LkpdEditorModal } from './lkpd/LkpdEditorModal';
import { LkpdEmptyState } from './lkpd/LkpdEmptyState';
import { LkpdFeedbackBanner } from './lkpd/LkpdFeedbackBanner';
import { LkpdFilterBar } from './lkpd/LkpdFilterBar';
import { LkpdHeader } from './lkpd/LkpdHeader';
import { LkpdList } from './lkpd/LkpdList';
import { LkpdSheetPreview } from './lkpd/LkpdSheetPreview';
import { subjectUsesPaiElements, type CurriculumItem, type ElementPai, type LkpdWorksheet, type TeacherProfile, type Textbook } from '../types/pai';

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

      {/* Modal 1: Generate from Curriculum Item */}
      {showPickerModal && (
        <GenerateLkpdModal
          filteredCurriculumChoices={filteredCurriculumChoices}
          generatingForId={generatingForId}
          handleGenerateFromCurriculum={handleGenerateFromCurriculum}
          lkpds={lkpds}
          pickerSearch={pickerSearch}
          setPickerSearch={setPickerSearch}
          setShowPickerModal={setShowPickerModal}
          subjects={subjects}
        />
      )}

      {/* Modal 2: Edit / Manual Create LKPD */}
      {showEditor && (
        <LkpdEditorModal
          editingLkpd={editingLkpd}
          editorTheme={editorTheme}
          editorUsesElements={editorUsesElements}
          formActivities={formActivities}
          formCompetencyBasic={formCompetencyBasic}
          formElement={formElement}
          formGrade={formGrade}
          formIndicators={formIndicators}
          formKdCode={formKdCode}
          formLkpdTitle={formLkpdTitle}
          formMinutes={formMinutes}
          formObjectives={formObjectives}
          formRubric={formRubric}
          formSemester={formSemester}
          formSteps={formSteps}
          formSubject={formSubject}
          formTools={formTools}
          formTopicTitle={formTopicTitle}
          handleSaveEditor={handleSaveEditor}
          saving={saving}
          setFormActivities={setFormActivities}
          setFormCompetencyBasic={setFormCompetencyBasic}
          setFormElement={setFormElement}
          setFormGrade={setFormGrade}
          setFormIndicators={setFormIndicators}
          setFormKdCode={setFormKdCode}
          setFormLkpdTitle={setFormLkpdTitle}
          setFormMinutes={setFormMinutes}
          setFormObjectives={setFormObjectives}
          setFormRubric={setFormRubric}
          setFormSemester={setFormSemester}
          setFormSteps={setFormSteps}
          setFormSubject={setFormSubject}
          setFormTools={setFormTools}
          setFormTopicTitle={setFormTopicTitle}
          setShowEditor={setShowEditor}
          subjects={subjects}
        />
      )}
    </div>
  );
}
