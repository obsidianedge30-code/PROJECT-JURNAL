import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Download, Pencil, Plus, Printer, Sparkles, Trash2 } from 'lucide-react';
import { downloadCsv } from '../lib/csvExport';
import { deleteJournal, saveJournal } from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import { formatIndonesianDate, getTodayIsoDate } from '../lib/validation';
import {
  PAI_CURRICULUM_TEMPLATES,
  PAI_ELEMENTS,
  subjectUsesPaiElements,
  type ClassRoom,
  type CurriculumItem,
  type ElementPai,
  type TeachingJournal,
  type Textbook,
} from '../types/pai';

export interface ChapterMeetingPlan {
  meetingIndex: number;
  totalMeetings: number;
  subTopic: string;
  objective: string;
  activities: string;
  nextTopicPlan: string;
}

export function breakDownChapterMeetings(item: CurriculumItem): ChapterMeetingPlan[] {
  const rawLines = (item.subMaterials || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^[•\-\*\d\.]+\s*/, '').trim())
    .filter(Boolean);

  const indicatorLines = (item.indicators || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\d\.\-\*•]+\s*/, '').trim())
    .filter(Boolean);

  const jpMeetings = Math.max(1, Math.round((item.allocationJp || 6) / 3));
  const totalMeetings = Math.max(1, Math.max(rawLines.length, jpMeetings));

  const plans: ChapterMeetingPlan[] = [];

  for (let i = 0; i < totalMeetings; i++) {
    const meetingNum = i + 1;
    const subTopic =
      rawLines[i] ||
      (i === 0
        ? `Pengantar & Pemahaman Konsep ${item.topicTitle}`
        : i === totalMeetings - 1
        ? `Praktik, Evaluasi & Penerapan Nilai ${item.topicTitle}`
        : `Pendalaman Materi Bagian ${meetingNum} ${item.topicTitle}`);

    const objective =
      indicatorLines[i] ||
      (indicatorLines.length > 0 ? indicatorLines.slice(0, 2).join(' ') : item.competencyBasic);

    const nextTopicPlan =
      i + 1 < totalMeetings
        ? rawLines[i + 1] || `Pertemuan ke-${meetingNum + 1}: Lanjutan ${item.topicTitle}`
        : `Evaluasi materi dan asesmen sumatif ${item.topicTitle}`;

    const activities = `1. Pembukaan, pembiasaan tadarus/doa, dan apersepsi.\n2. Pembahasan materi: ${subTopic}.\n3. Diskusi kelas, latihan terbimbing dan tanya jawab.\n4. Refleksi pembelajaran dan persiapan materi: ${nextTopicPlan}.`;

    plans.push({
      meetingIndex: meetingNum,
      totalMeetings,
      subTopic,
      objective,
      activities,
      nextTopicPlan,
    });
  }

  return plans;
}

interface JournalViewProps {
  uid: string;
  subjects: string[];
  classes: ClassRoom[];
  journals: TeachingJournal[];
  curriculumItems?: CurriculumItem[];
  textbooks?: Textbook[];
  selectedClassId?: string;
  selectedSubject?: string;
  presetClassId?: string;
  presetSubject?: string;
  presetAttendanceSummary?: string;
  presetDate?: string;
  presetElement?: ElementPai;
  presetTopic?: string;
  presetLearningObjective?: string;
  presetFollowUp?: string;
  onClearPreset: () => void;
  onRefreshAll: () => Promise<void>;
}

export function JournalView({
  uid,
  subjects,
  classes,
  journals,
  curriculumItems = [],
  textbooks = [],
  selectedClassId,
  selectedSubject,
  presetClassId,
  presetSubject,
  presetAttendanceSummary,
  presetDate,
  presetElement,
  presetTopic,
  presetLearningObjective,
  presetFollowUp,
  onClearPreset,
  onRefreshAll,
}: JournalViewProps) {
  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [filterClassId, setFilterClassId] = useState<string>('all');
  const [filterElement, setFilterElement] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<TeachingJournal | null>(null);

  const [classId, setClassId] = useState(presetClassId || selectedClassId || classes[0]?.id || '');
  const [subject, setSubject] = useState(presetSubject || selectedSubject || subjects[0] || '');
  const [date, setDate] = useState(presetDate || getTodayIsoDate());
  const [periodRange, setPeriodRange] = useState('Jam ke 1-3');
  const [elementPai, setElementPai] = useState<ElementPai>("Al-Qur'an dan Hadis");
  const [topic, setTopic] = useState('');
  const [learningObjective, setLearningObjective] = useState('');
  const [activities, setActivities] = useState('');
  const [reflection, setReflection] = useState('');
  const [followUp, setFollowUp] = useState(presetFollowUp || '');
  const [attendanceSummary, setAttendanceSummary] = useState(presetAttendanceSummary || '');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [activePlanIndex, setActivePlanIndex] = useState<number | null>(null);

  useEffect(() => {
    if (
      presetClassId ||
      presetAttendanceSummary ||
      presetSubject ||
      presetTopic ||
      presetLearningObjective ||
      presetElement ||
      presetFollowUp
    ) {
      setEditing(null);
      if (presetClassId) setClassId(presetClassId);
      if (presetSubject) setSubject(presetSubject);
      if (presetDate) setDate(presetDate);
      if (presetAttendanceSummary) setAttendanceSummary(presetAttendanceSummary);
      if (presetElement) setElementPai(presetElement);
      if (presetTopic) setTopic(presetTopic);
      if (presetLearningObjective) setLearningObjective(presetLearningObjective);
      if (presetFollowUp) setFollowUp(presetFollowUp);
      setShowForm(true);
      onClearPreset();
    }
  }, [
    presetClassId,
    presetSubject,
    presetAttendanceSummary,
    presetDate,
    presetElement,
    presetTopic,
    presetLearningObjective,
    presetFollowUp,
    onClearPreset,
  ]);

  const filteredJournals = useMemo(() => {
    return journals.filter((j) => {
      const jSubject = j.subject || subjects[0];
      if (filterSubject !== 'all' && jSubject !== filterSubject) return false;
      if (filterClassId !== 'all' && j.classId !== filterClassId) return false;
      if (filterElement !== 'all' && j.elementPai !== filterElement) return false;
      return true;
    });
  }, [journals, filterSubject, filterClassId, filterElement, subjects]);

  const activeClassObj = useMemo(() => {
    return classes.find((c) => c.id === classId) || classes[0] || null;
  }, [classes, classId]);

  const availableChapters = useMemo(() => {
    if (!curriculumItems) return [];
    return curriculumItems.filter((c) => {
      const matchSubject = (c.subject || subjects[0]) === (subject || subjects[0]);
      const matchGrade = activeClassObj ? c.gradeLevel === activeClassObj.gradeLevel : true;
      return matchSubject && matchGrade;
    });
  }, [curriculumItems, subject, subjects, activeClassObj]);

  const selectedChapter = useMemo(() => {
    return availableChapters.find((c) => c.id === selectedChapterId) || null;
  }, [availableChapters, selectedChapterId]);

  const selectedBook = useMemo(() => {
    if (!selectedChapter?.bookId || !textbooks) return null;
    return textbooks.find((b) => b.id === selectedChapter.bookId) || null;
  }, [selectedChapter, textbooks]);

  const chapterPlans = useMemo(() => {
    if (!selectedChapter) return [];
    return breakDownChapterMeetings(selectedChapter);
  }, [selectedChapter]);

  const applyChapterMeetingPlan = (ch: CurriculumItem, plan: ChapterMeetingPlan) => {
    setActivePlanIndex(plan.meetingIndex);
    setTopic(`${ch.topicTitle} (Pertemuan ${plan.meetingIndex}/${plan.totalMeetings}: ${plan.subTopic})`);
    setPeriodRange('Jam ke 1-3');
    if (subjectUsesPaiElements(subject)) {
      setElementPai(ch.elementPai === 'Umum' ? "Al-Qur'an dan Hadis" : ch.elementPai);
    } else {
      setElementPai('Umum');
    }
    setLearningObjective(plan.objective);
    setActivities(plan.activities);
    setFollowUp(plan.nextTopicPlan);
  };

  const openNewForm = () => {
    setEditing(null);
    setSelectedChapterId('');
    setActivePlanIndex(null);
    setClassId(selectedClassId || classes[0]?.id || '');
    const initialSubj =
      filterSubject !== 'all' ? filterSubject : selectedSubject || subjects[0] || '';
    setSubject(initialSubj);
    setDate(getTodayIsoDate());
    setPeriodRange('Jam ke 1-3');
    setElementPai(subjectUsesPaiElements(initialSubj) ? "Al-Qur'an dan Hadis" : 'Umum');
    setTopic('');
    setLearningObjective('');
    setActivities('');
    setReflection('');
    setFollowUp('');
    setAttendanceSummary('');
    setShowForm(true);
  };

  const openEditForm = (item: TeachingJournal) => {
    setEditing(item);
    setSelectedChapterId('');
    setActivePlanIndex(null);
    setClassId(item.classId);
    setSubject(item.subject || subjects[0] || '');
    setDate(item.date);
    setPeriodRange(item.periodRange);
    setElementPai(item.elementPai);
    setTopic(item.topic);
    setLearningObjective(item.learningObjective);
    setActivities(item.activities);
    setReflection(item.reflection || '');
    setFollowUp(item.followUp || '');
    setAttendanceSummary(item.attendanceSummary || '');
    setShowForm(true);
  };

  const applyTemplate = (templateIndex: number) => {
    const tpl = PAI_CURRICULUM_TEMPLATES[templateIndex];
    if (!tpl) return;
    setElementPai(tpl.elementPai);
    setTopic(tpl.topic);
    setLearningObjective(tpl.learningObjective);
    setActivities(tpl.activities);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cls = classes.find((c) => c.id === classId);
    if (!cls || !topic.trim() || !learningObjective.trim() || !activities.trim()) return;
    const usesElements = subjectUsesPaiElements(subject || subjects[0]);
    setSaving(true);
    try {
      await saveJournal(
        uid,
        {
          classId: cls.id,
          className: cls.name,
          subject: subject || subjects[0],
          date,
          periodRange: periodRange.trim() || 'Jam ke 1-3',
          elementPai: usesElements ? (elementPai === 'Umum' ? "Al-Qur'an dan Hadis" : elementPai) : 'Umum',
          topic: topic.trim(),
          learningObjective: learningObjective.trim(),
          activities: activities.trim(),
          reflection: reflection.trim(),
          followUp: followUp.trim(),
          attendanceSummary: attendanceSummary.trim(),
        },
        editing?.id
      );
      await onRefreshAll();
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await deleteJournal(id);
      await onRefreshAll();
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      'Jurnal_Mengajar_SMP.csv',
      [
        'Tanggal',
        'Mata Pelajaran',
        'Kelas',
        'Jam Pelajaran',
        'Elemen / Fokus Materi',
        'Materi Pokok',
        'Tujuan Pembelajaran',
        'Kegiatan Pembelajaran',
        'Ringkasan Absensi',
        'Refleksi',
        'Tindak Lanjut',
      ],
      filteredJournals.map((j) => {
        const jSubj = j.subject || subjects[0];
        const showEl = subjectUsesPaiElements(jSubj) && j.elementPai !== 'Umum';
        return [
          j.date,
          jSubj,
          j.className,
          j.periodRange,
          showEl ? j.elementPai : '-',
          j.topic,
          j.learningObjective,
          j.activities,
          j.attendanceSummary || '-',
          j.reflection || '-',
          j.followUp || '-',
        ];
      })
    );
  };

  const formTheme = getSubjectTheme(subject, subjects);
  const formUsesElements = subjectUsesPaiElements(subject);
  const filterUsesElements = filterSubject === 'all' || subjectUsesPaiElements(filterSubject);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Jurnal Mengajar Harian</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Langkah 5: Dokumentasikan materi Kurikulum Merdeka per mata pelajaran, kegiatan kelas, dan refleksi mengajar.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filterClassId}
            onChange={(e) => setFilterClassId(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            <option value="all">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>
          {filterUsesElements && (
            <select
              value={filterElement}
              onChange={(e) => setFilterElement(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Semua Elemen PAI</option>
              {PAI_ELEMENTS.map((el) => (
                <option key={el} value={el}>
                  {el}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredJournals.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={filteredJournals.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak</span>
          </button>
          <button
            type="button"
            disabled={classes.length === 0}
            onClick={openNewForm}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tulis Jurnal</span>
          </button>
        </div>
      </div>

      {/* Contrasting Subject Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 no-print">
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
              onClick={() => {
                setFilterSubject(subj);
                if (!subjectUsesPaiElements(subj)) {
                  setFilterElement('all');
                }
              }}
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

      {showForm && classes.length > 0 && (
        <form
          onSubmit={handleSave}
          className={`bg-white border rounded-xl p-6 space-y-5 no-print ${formTheme.borderTint}`}
        >
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 ${formTheme.headerBorderTint}`}>
            <div>
              <h3 className={`text-base font-semibold ${formTheme.textAccent}`}>
                {editing ? 'Ubah Entri Jurnal Mengajar' : 'Tulis Jurnal Mengajar Baru'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Integrasikan buku ajar dan pilih bedah bab di bawah agar materi di seluruh kelas paralel selaras dan konsisten.
              </p>
            </div>
            {selectedBook && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate max-w-[280px]" title={selectedBook.title}>
                  Buku: {selectedBook.title}
                </span>
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Mata Pelajaran *
              </label>
              {subjects.length <= 4 ? (
                <div className="flex flex-wrap gap-2">
                  {subjects.map((subj) => {
                    const theme = getSubjectTheme(subj, subjects);
                    const selected = subject === subj;
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => {
                          setSubject(subj);
                          setSelectedChapterId('');
                          setActivePlanIndex(null);
                          if (!subjectUsesPaiElements(subj)) {
                            setElementPai('Umum');
                          } else if (elementPai === 'Umum') {
                            setElementPai("Al-Qur'an dan Hadis");
                          }
                        }}
                        className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                          selected ? theme.activeSegment : theme.inactiveSegment
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-xs shrink-0 ${selected ? 'bg-white' : theme.swatchBg}`}
                          aria-hidden="true"
                        />
                        <span>{subj}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <select
                  value={subject}
                  onChange={(e) => {
                    const nextSubj = e.target.value;
                    setSubject(nextSubj);
                    setSelectedChapterId('');
                    setActivePlanIndex(null);
                    if (!subjectUsesPaiElements(nextSubj)) {
                      setElementPai('Umum');
                    } else if (elementPai === 'Umum') {
                      setElementPai("Al-Qur'an dan Hadis");
                    }
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {subjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Kelas *</label>
              <select
                value={classId}
                onChange={(e) => {
                  setClassId(e.target.value);
                  setSelectedChapterId('');
                  setActivePlanIndex(null);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Kelas {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Tanggal *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jam Pelajaran *
              </label>
              <input
                type="text"
                required
                maxLength={30}
                value={periodRange}
                onChange={(e) => setPeriodRange(e.target.value)}
                placeholder="Mis. Jam ke 1-3"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Integrasi Buku Ajar & Bedah Bab Pertemuan */}
          <div className="bg-slate-50/90 border border-slate-200/90 rounded-xl p-4.5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                    <span>Bedah Bab & Rujukan Buku Ajar</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 uppercase">
                      Kurikulum Merdeka
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Pilih bab resmi dan klik sesi pertemuan di bawah untuk mengisi materi, TP, kegiatan, dan tindak lanjut secara otomatis agar kelas paralel tetap selaras.
                  </p>
                </div>
              </div>

              {selectedBook && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200 text-[11px] font-medium text-blue-800 self-start sm:self-auto">
                  <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate max-w-[220px]" title={selectedBook.title}>
                    {selectedBook.title}
                  </span>
                  {selectedChapter?.pageRange && (
                    <span className="text-blue-600 font-mono font-semibold">
                      (Hal. {selectedChapter.pageRange})
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="grid sm:grid-cols-3 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Pilih Bab / Capaian Pembelajaran Resmi ({subject} - Kelas {activeClassObj?.name || ''}):
                </label>
                {availableChapters.length > 0 ? (
                  <select
                    value={selectedChapterId}
                    onChange={(e) => {
                      const chId = e.target.value;
                      setSelectedChapterId(chId);
                      setActivePlanIndex(null);
                    }}
                    className="w-full px-3 py-2 text-xs sm:text-sm font-medium border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">-- Pilih Bab untuk Membedah Jumlah Pertemuan & Materi --</option>
                    {availableChapters.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        [Kls {ch.gradeLevel} · Sem {ch.semester}] {ch.kdCode ? `${ch.kdCode}: ` : ''}{ch.topicTitle} ({ch.allocationJp || 6} JP)
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                    Belum ada data materi/bab untuk Kelas {activeClassObj?.name || ''} ({subject}). Anda tetap dapat mengisi jurnal manual di bawah atau menambahkan bab di tab <strong>Bahan Ajar & CP</strong>.
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Atau Contoh Kurikulum Cepat:
                </label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value !== '') {
                      applyTemplate(Number(e.target.value));
                      setSelectedChapterId('');
                      setActivePlanIndex(null);
                    }
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
                >
                  <option value="" disabled>
                    Pilih Template Cepat SMP...
                  </option>
                  {PAI_CURRICULUM_TEMPLATES.map((tpl, idx) => (
                    <option key={tpl.topic} value={idx}>
                      Kls {tpl.gradeLevel}: {tpl.topic.slice(0, 26)}...
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Bedah Pertemuan Grid when chapter is selected */}
            {selectedChapter && (
              <div className="mt-3 pt-3 border-t border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Bedah Sesi untuk <strong>{selectedChapter.topicTitle}</strong></span>
                    <span className="text-[11px] font-normal text-slate-500">
                      (Total {selectedChapter.allocationJp} JP · Terbagi menjadi {chapterPlans.length} Kali Pertemuan)
                    </span>
                  </div>
                  <span className="text-[11px] text-emerald-700 font-medium">
                    ⚡ Klik kartu sesi di bawah untuk langsung menerapkan ke jurnal
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {chapterPlans.map((plan) => {
                    const isSelected = activePlanIndex === plan.meetingIndex;
                    return (
                      <button
                        key={plan.meetingIndex}
                        type="button"
                        onClick={() => applyChapterMeetingPlan(selectedChapter, plan)}
                        className={`text-left p-3 rounded-lg border transition-all text-xs relative ${
                          isSelected
                            ? 'bg-emerald-50/90 border-emerald-500 ring-2 ring-emerald-500/30 shadow-xs'
                            : 'bg-white border-slate-200 hover:border-emerald-300 hover:bg-slate-50/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-1.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                              isSelected
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            Pertemuan {plan.meetingIndex} dari {plan.totalMeetings}
                          </span>
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                              <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                              Diterapkan
                            </span>
                          )}
                        </div>

                        <div className="font-semibold text-xs text-slate-900 leading-snug line-clamp-2">
                          {plan.subTopic}
                        </div>

                        <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                          <strong className="text-slate-600">TP:</strong> {plan.objective}
                        </div>

                        <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                          <span className="truncate max-w-[170px]" title={`Berikutnya: ${plan.nextTopicPlan}`}>
                            Lanjutan: {plan.nextTopicPlan}
                          </span>
                          <span className={`font-semibold shrink-0 ${isSelected ? 'text-emerald-700' : 'text-slate-600'}`}>
                            {isSelected ? '✓ Aktif' : 'Pilih Sesi →'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-4 gap-4">
            {formUsesElements && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Elemen PAI *
                </label>
                <select
                  value={elementPai === 'Umum' ? "Al-Qur'an dan Hadis" : elementPai}
                  onChange={(e) => setElementPai(e.target.value as ElementPai)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {PAI_ELEMENTS.map((el) => (
                    <option key={el} value={el}>
                      {el}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className={formUsesElements ? 'sm:col-span-2' : 'sm:col-span-3'}>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Topik / Materi Pokok *
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Contoh: Al-Qur'an dan Sunnah sebagai Pedoman Hidup"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Ringkasan Kehadiran (Opsional)
              </label>
              <input
                type="text"
                maxLength={120}
                value={attendanceSummary}
                onChange={(e) => setAttendanceSummary(e.target.value)}
                placeholder="Mis. H: 30 · S: 1 · I: 1 · A: 0"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tujuan Pembelajaran *
              </label>
              <textarea
                rows={3}
                required
                maxLength={500}
                value={learningObjective}
                onChange={(e) => setLearningObjective(e.target.value)}
                placeholder="Peserta didik mampu..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Kegiatan Pembelajaran *
              </label>
              <textarea
                rows={3}
                required
                maxLength={1000}
                value={activities}
                onChange={(e) => setActivities(e.target.value)}
                placeholder="1. Pembukaan & tadarus... 2. Inti... 3. Penutup..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Refleksi / Catatan Proses (Opsional)
              </label>
              <textarea
                rows={2}
                maxLength={600}
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                placeholder="Mis. Siswa antusias berdiskusi; 3 siswa perlu bimbingan tajwid"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tindak Lanjut (Opsional)
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={followUp}
                onChange={(e) => setFollowUp(e.target.value)}
                placeholder="Mis. Remedial bacaan tartil sebelum jam pelajaran berikutnya"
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
              disabled={saving}
              className={`px-4 py-2 text-sm font-medium disabled:opacity-60 rounded-lg transition-colors ${formTheme.solidButton}`}
            >
              {saving ? 'Menyimpan...' : 'Simpan Jurnal'}
            </button>
          </div>
        </form>
      )}

      {filteredJournals.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900">Belum Ada Jurnal Mengajar</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {classes.length === 0
              ? 'Tambahkan kelas di menu Kelas & Siswa terlebih dahulu sebelum menulis jurnal mengajar.'
              : 'Klik "Tulis Jurnal" di atas untuk mencatat pertemuan PAI hari ini beserta tujuan pembelajaran dan refleksi.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredJournals.map((item) => {
            const itemSubject = item.subject || subjects[0];
            const cardTheme = getSubjectTheme(itemSubject, subjects);
            return (
            <article
              key={item.id}
              className={`bg-white border rounded-xl overflow-hidden ${cardTheme.borderTint}`}
            >
              <div className={`px-6 py-4 border-b flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${cardTheme.surfaceTint} ${cardTheme.headerBorderTint}`}>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="font-mono tabular-nums">
                      {formatIndonesianDate(item.date)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-900">Kelas {item.className}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`inline-flex items-center gap-1.5 font-semibold ${cardTheme.subTextAccent}`}>
                      <span className={`w-2 h-2 rounded-xs shrink-0 ${cardTheme.swatchBg}`} aria-hidden="true" />
                      <span>{itemSubject}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.periodRange}</span>
                    {subjectUsesPaiElements(itemSubject) && item.elementPai !== 'Umum' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-700 font-medium">{item.elementPai}</span>
                      </>
                    )}
                    {item.attendanceSummary && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.attendanceSummary}</span>
                      </>
                    )}
                  </div>
                  <h3 className={`text-base font-semibold ${cardTheme.textAccent}`}>{item.topic}</h3>
                </div>
                <div className="flex items-center gap-1 shrink-0 no-print">
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    aria-label="Ubah jurnal"
                    className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={() => handleDelete(item.id)}
                    aria-label="Hapus jurnal"
                    className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-4">

              <div className="grid md:grid-cols-2 gap-5 text-sm">
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 mb-1">
                    Tujuan Pembelajaran
                  </h4>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                    {item.learningObjective}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 mb-1">
                    Kegiatan Pembelajaran
                  </h4>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                    {item.activities}
                  </p>
                </div>
              </div>

              {(item.reflection || item.followUp) && (
                <div className="grid md:grid-cols-2 gap-5 pt-3 border-t border-slate-100 text-sm">
                  {item.reflection && (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 mb-1">
                        Refleksi Guru
                      </h4>
                      <p className="text-slate-600 leading-relaxed">{item.reflection}</p>
                    </div>
                  )}
                  {item.followUp && (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 mb-1">
                        Rencana Tindak Lanjut
                      </h4>
                      <p className="text-slate-600 leading-relaxed">{item.followUp}</p>
                    </div>
                  )}
                </div>
              )}
              </div>
            </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
