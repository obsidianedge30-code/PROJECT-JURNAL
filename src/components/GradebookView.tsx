import { useEffect, useMemo, useState } from 'react';
import { Download, GraduationCap, Plus, Save, Trash2 } from 'lucide-react';
import { downloadCsv } from '../lib/csvExport';
import {
  createAssessment,
  deleteAssessment,
  fetchGradesForClass,
  saveStudentGradesBatch,
} from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import { getTodayIsoDate } from '../lib/validation';
import {
  ASSESSMENT_CATEGORIES,
  PAI_ELEMENTS,
  subjectUsesPaiElements,
  type Assessment,
  type AssessmentCategory,
  type ClassRoom,
  type ElementPai,
  type Student,
  type StudentGrade,
  type TeacherProfile,
} from '../types/pai';

interface GradebookViewProps {
  uid: string;
  profile: TeacherProfile | null;
  subjects: string[];
  classes: ClassRoom[];
  students: Student[];
  assessments: Assessment[];
  selectedClassId: string;
  selectedSubject: string;
  onSelectClass: (classId: string) => void;
  onSelectSubject: (subject: string) => void;
  onRefreshAll: () => Promise<void>;
}

export function GradebookView({
  uid,
  profile,
  subjects,
  classes,
  students,
  assessments,
  selectedClassId,
  selectedSubject,
  onSelectClass,
  onSelectSubject,
  onRefreshAll,
}: GradebookViewProps) {
  const kktp = profile?.kktp ?? 75;
  const activeSubject = subjects.includes(selectedSubject) ? selectedSubject : subjects[0];
  const subjectTheme = getSubjectTheme(activeSubject, subjects);

  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || classes[0] || null,
    [classes, selectedClassId]
  );

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === activeClass?.id)
        .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name)),
    [students, activeClass]
  );

  const classAssessments = useMemo(
    () =>
      assessments.filter(
        (a) => a.classId === activeClass?.id && (a.subject || subjects[0]) === activeSubject
      ),
    [assessments, activeClass, activeSubject, subjects]
  );

  const [grades, setGrades] = useState<StudentGrade[]>([]);
  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [loadingGrades, setLoadingGrades] = useState(false);
  const [savingGrades, setSavingGrades] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AssessmentCategory>('Sumatif');
  const [elementPai, setElementPai] = useState<ElementPai>("Al-Qur'an dan Hadis");
  const [date, setDate] = useState(getTodayIsoDate());
  const [weight, setWeight] = useState('25');
  const [creatingAssessment, setCreatingAssessment] = useState(false);
  const [deletingAssessmentId, setDeletingAssessmentId] = useState<string | null>(null);

  const showPaiElements = subjectUsesPaiElements(activeSubject);

  useEffect(() => {
    if (!subjectUsesPaiElements(activeSubject)) {
      setElementPai('Umum');
    } else {
      setElementPai("Al-Qur'an dan Hadis");
    }
  }, [activeSubject]);

  useEffect(() => {
    if (!activeClass) return;
    let cancelled = false;
    setLoadingGrades(true);
    fetchGradesForClass(uid, activeClass.id)
      .then((rows) => {
        if (cancelled) return;
        setGrades(rows);
        const map: Record<string, string> = {};
        rows.forEach((g) => {
          map[`${g.assessmentId}_${g.studentId}`] = String(g.score);
        });
        setDraftScores(map);
      })
      .finally(() => {
        if (!cancelled) setLoadingGrades(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeClass?.id, uid, assessments.length]);

  const existingKeys = useMemo(() => {
    const s = new Set<string>();
    grades.forEach((g) => s.add(`${g.assessmentId}_${g.studentId}`));
    return s;
  }, [grades]);

  const handleCreateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !title.trim()) return;
    setCreatingAssessment(true);
    try {
      await createAssessment(uid, {
        classId: activeClass.id,
        className: activeClass.name,
        subject: activeSubject,
        title: title.trim(),
        category,
        elementPai: showPaiElements ? elementPai : 'Umum',
        date,
        maxScore: 100,
        weight: Number(weight) || 20,
      });
      await onRefreshAll();
      setTitle('');
      setShowAddForm(false);
    } finally {
      setCreatingAssessment(false);
    }
  };

  const handleDeleteAssessment = async (assessmentId: string) => {
    if (deletingAssessmentId) return;
    setDeletingAssessmentId(assessmentId);
    try {
      await deleteAssessment(uid, assessmentId);
      await onRefreshAll();
    } finally {
      setDeletingAssessmentId(null);
    }
  };

  const handleSaveScores = async () => {
    if (!activeClass) return;
    const updates: {
      assessmentId: string;
      studentId: string;
      score: number;
      note?: string;
      exists: boolean;
    }[] = [];

    classAssessments.forEach((ass) => {
      classStudents.forEach((stu) => {
        const key = `${ass.id}_${stu.id}`;
        const raw = draftScores[key];
        if (raw === undefined || raw.trim() === '') return;
        const num = Number(raw);
        if (!Number.isFinite(num)) return;
        const clamped = Math.min(100, Math.max(0, num));
        const existingGrade = grades.find(
          (g) => g.assessmentId === ass.id && g.studentId === stu.id
        );
        if (!existingGrade || existingGrade.score !== clamped) {
          updates.push({
            assessmentId: ass.id,
            studentId: stu.id,
            score: clamped,
            note: existingGrade?.note || '',
            exists: existingKeys.has(key),
          });
        }
      });
    });

    if (updates.length === 0) {
      setSavedNotice('Tidak ada perubahan nilai baru untuk disimpan.');
      return;
    }

    setSavingGrades(true);
    setSavedNotice(null);
    try {
      await saveStudentGradesBatch(uid, activeClass.id, updates);
      const refreshed = await fetchGradesForClass(uid, activeClass.id);
      setGrades(refreshed);
      setSavedNotice(`${updates.length} data nilai berhasil disimpan ke database.`);
    } finally {
      setSavingGrades(false);
    }
  };

  const computeAverage = (studentId: string): number | null => {
    let weightedSum = 0;
    let totalWeight = 0;
    let simpleSum = 0;
    let simpleCount = 0;

    classAssessments.forEach((ass) => {
      const val = draftScores[`${ass.id}_${studentId}`];
      if (val === undefined || val.trim() === '') return;
      const num = Number(val);
      if (!Number.isFinite(num)) return;
      simpleSum += num;
      simpleCount += 1;
      if (ass.weight > 0) {
        weightedSum += num * ass.weight;
        totalWeight += ass.weight;
      }
    });

    if (simpleCount === 0) return null;
    if (totalWeight > 0) {
      return Math.round((weightedSum / totalWeight) * 10) / 10;
    }
    return Math.round((simpleSum / simpleCount) * 10) / 10;
  };

  const handleExportCsv = () => {
    if (!activeClass) return;
    const safeSubject = activeSubject.replace(/[^a-zA-Z0-9]+/g, '_');
    const headers = [
      'No',
      'NIS',
      'Nama Siswa',
      'Mata Pelajaran',
      ...classAssessments.map((a) => `${a.title} (${a.category})`),
      'Rata-rata',
      `Status (KKTP ${kktp})`,
    ];
    const rows = classStudents.map((stu, idx) => {
      const avg = computeAverage(stu.id);
      const status =
        avg === null ? 'Belum dinilai' : avg >= kktp ? 'Tuntas' : 'Perlu Bimbingan';
      return [
        idx + 1,
        stu.nis || '-',
        stu.name,
        activeSubject,
        ...classAssessments.map((a) => draftScores[`${a.id}_${stu.id}`] ?? ''),
        avg ?? '-',
        status,
      ];
    });
    downloadCsv(`Daftar_Nilai_${safeSubject}_${activeClass.name}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Daftar Nilai per Mata Pelajaran</h2>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            Langkah 4: Buat kolom penilaian ({activeSubject}) · Batas KKTP saat ini: {kktp}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {classes.length > 0 && (
            <select
              value={activeClass?.id || ''}
              onChange={(e) => {
                onSelectClass(e.target.value);
                setSavedNotice(null);
              }}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 font-medium"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Kelas {c.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={!activeClass}
            onClick={() => setShowAddForm((v) => !v)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap ${subjectTheme.solidButton}`}
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kolom Nilai</span>
          </button>
        </div>
      </div>

      {/* Contrasting Subject Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {subjects.map((subj) => {
          const theme = getSubjectTheme(subj, subjects);
          const active = subj === activeSubject;
          return (
            <button
              key={subj}
              type="button"
              onClick={() => {
                onSelectSubject(subj);
                setSavedNotice(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                active ? theme.activeSegment : theme.inactiveSegment
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
                aria-hidden="true"
              />
              <span>{subj}</span>
            </button>
          );
        })}
      </div>

      {showAddForm && activeClass && (
        <form
          onSubmit={handleCreateAssessment}
          className={`bg-white border rounded-xl p-6 space-y-4 ${subjectTheme.borderTint}`}
        >
          <h3 className={`text-base font-semibold ${subjectTheme.textAccent}`}>
            Tambah Komponen Penilaian · Kelas {activeClass.name} · {activeSubject}
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className={showPaiElements ? 'lg:col-span-2' : 'lg:col-span-3'}>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Judul Penilaian *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  showPaiElements
                    ? 'Mis. Praktik Wudu & Salat / Sumatif Bab 1'
                    : 'Mis. Setoran Hafalan Juz 30 / Evaluasi Tajwid'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AssessmentCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {ASSESSMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            {showPaiElements && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Elemen PAI</label>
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
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Bobot (%) &amp; Tanggal
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-20 px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="flex-1 px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={creatingAssessment}
              className={`px-4 py-2 text-sm font-medium disabled:opacity-60 rounded-lg transition-colors ${subjectTheme.solidButton}`}
            >
              {creatingAssessment ? 'Menyimpan...' : 'Buat Kolom Penilaian'}
            </button>
          </div>
        </form>
      )}

      {!activeClass || classStudents.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <GraduationCap className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-slate-700">
            {!activeClass
              ? 'Belum ada kelas terdaftar.'
              : `Kelas ${activeClass.name} belum memiliki daftar siswa.`}
          </p>
          <p className="text-xs text-slate-500">
            Tambahkan kelas dan siswa di menu Kelas &amp; Siswa untuk mulai mengisi daftar nilai.
          </p>
        </div>
      ) : (
        <div className={`bg-white border rounded-xl overflow-hidden ${subjectTheme.borderTint}`}>
          <div className={`p-5 border-b flex flex-wrap items-center justify-between gap-4 ${subjectTheme.surfaceTint} ${subjectTheme.headerBorderTint}`}>
            <div>
              <h3 className={`text-base font-semibold inline-flex items-center gap-2 ${subjectTheme.textAccent}`}>
                <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${subjectTheme.swatchBg}`} aria-hidden="true" />
                <span>Leger Nilai Kelas {activeClass.name} · {activeSubject}</span>
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                {classStudents.length} siswa · {classAssessments.length} kolom penilaian
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={classAssessments.length === 0}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh CSV</span>
              </button>
              <button
                type="button"
                onClick={handleSaveScores}
                disabled={savingGrades || classAssessments.length === 0}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap ${subjectTheme.solidButton}`}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingGrades ? 'Menyimpan...' : 'Simpan Nilai'}</span>
              </button>
            </div>
          </div>

          {savedNotice && (
            <div className="mx-5 mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-medium text-emerald-800">
              {savedNotice}
            </div>
          )}

          {loadingGrades ? (
            <div className="p-8 text-center text-sm text-slate-500">Memuat daftar nilai...</div>
          ) : classAssessments.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">
                Belum ada kolom penilaian {activeSubject} untuk Kelas {activeClass.name}
              </p>
              <p className="text-xs text-slate-500">
                Klik &ldquo;Tambah Kolom Nilai&rdquo; di atas untuk membuat penilaian Formatif, Sumatif, atau Praktik Ibadah.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 w-12 text-right">No</th>
                    <th className="py-3 px-4 min-w-[180px]">Nama Siswa</th>
                    {classAssessments.map((ass) => (
                      <th key={ass.id} className="py-3 px-3 min-w-[140px]">
                        <div className="flex items-start justify-between gap-1">
                          <div>
                            <div className="text-slate-900 font-semibold leading-snug">
                              {ass.title}
                            </div>
                            <div className="text-[11px] font-normal text-slate-500 mt-0.5 tabular-nums">
                              {ass.category} · Bobot {ass.weight}%
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={deletingAssessmentId === ass.id}
                            onClick={() => handleDeleteAssessment(ass.id)}
                            aria-label={`Hapus ${ass.title}`}
                            className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </th>
                    ))}
                    <th className="py-3 px-4 text-right w-24">Rata-rata</th>
                    <th className="py-3 px-4 w-36">Ketuntasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {classStudents.map((stu, idx) => {
                    const avg = computeAverage(stu.id);
                    const isPass = avg !== null && avg >= kktp;
                    return (
                      <tr key={stu.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900">{stu.name}</td>
                        {classAssessments.map((ass) => {
                          const key = `${ass.id}_${stu.id}`;
                          return (
                            <td key={ass.id} className="py-2 px-3">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                step="0.5"
                                value={draftScores[key] ?? ''}
                                onChange={(e) =>
                                  setDraftScores((prev) => ({
                                    ...prev,
                                    [key]: e.target.value,
                                  }))
                                }
                                placeholder="0-100"
                                className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums text-right border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                              />
                            </td>
                          );
                        })}
                        <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {avg !== null ? avg.toFixed(1) : '-'}
                        </td>
                        <td className="py-2.5 px-4 text-xs font-medium">
                          {avg === null ? (
                            <span className="text-slate-400">Belum dinilai</span>
                          ) : isPass ? (
                            <span className="text-emerald-700">Tuntas</span>
                          ) : (
                            <span className="text-amber-700">Perlu Bimbingan</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
