import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Database,
  FileText,
  GraduationCap,
  Settings,
  Users,
} from 'lucide-react';
import { saveTeacherProfile, seedSampleWorkspace } from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import { formatIndonesianDate, getTodayIsoDate } from '../lib/validation';
import {
  DEFAULT_SUBJECTS,
  type Assessment,
  type AttendanceSession,
  type ClassRoom,
  type DayOfWeek,
  type Student,
  type TeacherProfile,
  type TeachingJournal,
  type TeachingSchedule,
  type WorkspaceTab,
} from '../types/pai';

interface OverviewGuideViewProps {
  uid: string;
  userDisplayName: string;
  profile: TeacherProfile | null;
  subjects: string[];
  classes: ClassRoom[];
  students: Student[];
  schedules: TeachingSchedule[];
  sessions: AttendanceSession[];
  assessments: Assessment[];
  journals: TeachingJournal[];
  onNavigate: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
  onRefreshAll: () => Promise<void>;
}

function getIndonesianDayToday(): DayOfWeek | 'Minggu' {
  const days: (DayOfWeek | 'Minggu')[] = [
    'Minggu',
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
    'Sabtu',
  ];
  return days[new Date().getDay()];
}

export function OverviewGuideView({
  uid,
  userDisplayName,
  profile,
  subjects,
  classes,
  students,
  schedules,
  sessions,
  assessments,
  journals,
  onNavigate,
  onRefreshAll,
}: OverviewGuideViewProps) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [name, setName] = useState(profile?.name || userDisplayName || '');
  const [nip, setNip] = useState(profile?.nip || '');
  const [schoolName, setSchoolName] = useState(profile?.schoolName || '');
  const [academicYear, setAcademicYear] = useState(profile?.academicYear || '2026/2027');
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>(profile?.semester || 'Ganjil');
  const [kktp, setKktp] = useState(String(profile?.kktp ?? 75));
  const [subjectsDraft, setSubjectsDraft] = useState<string[]>(
    profile?.subjects && profile.subjects.length > 0 ? profile.subjects : DEFAULT_SUBJECTS
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const todayName = getIndonesianDayToday();
  const todayIso = getTodayIsoDate();
  const todaySchedules = schedules
    .filter((s) => s.dayOfWeek === todayName)
    .sort((a, b) => a.periodStart - b.periodStart);

  const openProfileEditor = () => {
    setName(profile?.name || userDisplayName || '');
    setNip(profile?.nip || '');
    setSchoolName(profile?.schoolName || '');
    setAcademicYear(profile?.academicYear || '2026/2027');
    setSemester(profile?.semester || 'Ganjil');
    setKktp(String(profile?.kktp ?? 75));
    setSubjectsDraft(
      profile?.subjects && profile.subjects.length > 0 ? [...profile.subjects] : [...DEFAULT_SUBJECTS]
    );
    setEditingProfile(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !schoolName.trim()) return;
    const cleanSubjects = subjectsDraft.map((s) => s.trim()).filter(Boolean);
    const finalSubjects = cleanSubjects.length > 0 ? cleanSubjects : [...DEFAULT_SUBJECTS];
    setSavingProfile(true);
    setFeedback(null);
    try {
      await saveTeacherProfile(
        uid,
        {
          name: name.trim(),
          nip: nip.trim(),
          schoolName: schoolName.trim(),
          academicYear: academicYear.trim() || '2026/2027',
          semester,
          kktp: Number(kktp) || 75,
          subjects: finalSubjects,
        },
        Boolean(profile)
      );
      await onRefreshAll();
      setEditingProfile(false);
      setFeedback('Profil guru, daftar mata pelajaran, dan pengaturan KKTP berhasil disimpan.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSeedSample = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      await seedSampleWorkspace(uid, userDisplayName, Boolean(profile));
      await onRefreshAll();
      setFeedback('Contoh data Kelas VII-A dan VIII-A berhasil dimuat. Silakan jelajahi setiap menu.');
    } finally {
      setSeeding(false);
    }
  };

  const checklist = [
    {
      step: '01',
      title: 'Lengkapi Profil Guru & KKTP',
      desc: 'Isi nama guru, sekolah SMP, tahun ajaran, semester, dan batas ketuntasan (KKTP) sebagai acuan daftar nilai.',
      done: Boolean(profile && profile.schoolName),
      actionLabel: profile ? 'Ubah Profil' : 'Isi Profil Sekarang',
      onAction: openProfileEditor,
    },
    {
      step: '02',
      title: 'Buat Kelas & Masukkan Nama Siswa',
      desc: 'Mulai dengan membuat kelas (mis. VII-A, VIII-B). Anda bisa menempel daftar nama siswa sekaligus per baris.',
      done: classes.length > 0 && students.length > 0,
      actionLabel: 'Buka Kelas & Siswa',
      onAction: () => onNavigate('kelas'),
    },
    {
      step: '03',
      title: 'Susun Jadwal Mengajar Mingguan',
      desc: 'Masukkan jadwal mengajar PAI hari Senin–Sabtu agar Anda mudah mengakses absen dan jurnal setiap hari.',
      done: schedules.length > 0,
      actionLabel: 'Susun Jadwal',
      onAction: () => onNavigate('jadwal'),
    },
    {
      step: '04',
      title: 'Catat Absensi Siswa per Kelas',
      desc: 'Tandai kehadiran siswa (Hadir, Sakit, Izin, Alpa) pada tiap pertemuan dengan tombol cepat Hadir Semua.',
      done: sessions.length > 0,
      actionLabel: 'Catat Absensi',
      onAction: () => onNavigate('absensi'),
    },
    {
      step: '05',
      title: 'Isi Daftar Nilai & Jurnal Mengajar',
      desc: 'Buat kolom nilai (Formatif, Sumatif, Praktik Ibadah) dan tulis jurnal refleksi mengajar harian Kurikulum Merdeka.',
      done: assessments.length > 0 || journals.length > 0,
      actionLabel: 'Buka Jurnal & Nilai',
      onAction: () => onNavigate('jurnal'),
    },
  ];

  const completedCount = checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-8">
      {/* Top Hero / Orientation Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{profile?.schoolName || 'Sekolah Menengah Pertama'}</span>
              <span aria-hidden="true">·</span>
              <span>Tahun Ajaran {profile?.academicYear || '2026/2027'}</span>
              <span aria-hidden="true">·</span>
              <span>Semester {profile?.semester || 'Ganjil'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">KKTP {profile?.kktp ?? 75}</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight text-balance">
              Assalamu&apos;alaikum, {profile?.name || userDisplayName || 'Bapak/Ibu Guru'}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold">
              <span className="text-slate-500 font-medium">Mapel Diampu:</span>
              {subjects.map((subj, idx) => {
                const theme = getSubjectTheme(subj, subjects);
                return (
                  <span
                    key={subj}
                    className={`inline-flex items-center gap-1.5 ${theme.subTextAccent}`}
                  >
                    <span
                      className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`}
                      aria-hidden="true"
                    />
                    <span>{subj}</span>
                    {idx < subjects.length - 1 && (
                      <span className="text-slate-300 ml-1" aria-hidden="true">
                        ·
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Ikuti urutan 5 langkah di bawah ini untuk mengelola jadwal, absensi, nilai, dan jurnal mengajar untuk mata pelajaran {subjects.join(' & ')}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('analisis')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-emerald-800 bg-emerald-100/80 hover:bg-emerald-200/80 border border-emerald-300 rounded-lg transition-colors whitespace-nowrap shadow-2xs"
            >
              <BarChart3 className="w-4 h-4 text-emerald-700" />
              <span>Analisis &amp; Rangkuman</span>
            </button>
            <button
              type="button"
              onClick={openProfileEditor}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Settings className="w-4 h-4" />
              <span>Pengaturan Profil</span>
            </button>
            {classes.length === 0 && (
              <button
                type="button"
                onClick={handleSeedSample}
                disabled={seeding}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                <Database className="w-4 h-4" />
                <span>{seeding ? 'Memuat Contoh...' : 'Muat Contoh Data Awal'}</span>
              </button>
            )}
          </div>
        </div>

        {feedback && (
          <div className="mt-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800">
            {feedback}
          </div>
        )}
      </div>

      {/* Inline Profile Editor */}
      {editingProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Profil Guru &amp; Pengaturan Semester
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Identitas ini tampil pada kop ekspor absensi, daftar nilai, dan jurnal mengajar.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="text-sm text-slate-500 hover:text-slate-800"
            >
              Tutup
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Lengkap &amp; Gelar *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Muhammad Akbar, S.Pd.I."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                NIP / NUPTK (Opsional)
              </label>
              <input
                type="text"
                maxLength={40}
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="Contoh: 198905122022211004"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Sekolah SMP *
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Contoh: SMP Negeri 1 Bandung"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tahun Ajaran
              </label>
              <input
                type="text"
                required
                maxLength={20}
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2026/2027"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Semester Aktif
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                KKTP / Batas Ketuntasan (0–100)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={kktp}
                onChange={(e) => setKktp(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Mata Pelajaran yang Diampu *
                </label>
                <p className="text-xs text-slate-500">
                  Setiap mata pelajaran memiliki pemisahan di Jadwal, Absensi, Daftar Nilai, dan Jurnal Mengajar.
                </p>
              </div>
              {subjectsDraft.length < 10 && (
                <button
                  type="button"
                  onClick={() => setSubjectsDraft((prev) => [...prev, ''])}
                  className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  + Tambah Mapel
                </button>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {subjectsDraft.map((subj, idx) => {
                const theme = getSubjectTheme(subj, subjectsDraft);
                return (
                  <div key={idx} className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-xs shrink-0 ${theme.swatchBg}`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-mono text-slate-500 w-4 text-right tabular-nums">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={subj}
                      onChange={(e) =>
                        setSubjectsDraft((prev) =>
                          prev.map((item, i) => (i === idx ? e.target.value : item))
                        )
                      }
                      placeholder="Nama mata pelajaran"
                      className={`flex-1 px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 ${theme.borderTint} ${theme.surfaceTint}`}
                    />
                    {subjectsDraft.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSubjectsDraft((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="px-2.5 py-2 text-xs text-slate-500 hover:text-rose-600"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors"
            >
              {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </div>
        </form>
      )}

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Kelas Diajar</span>
            <BookOpen className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums font-mono">
            {classes.length}
          </p>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Total Siswa</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums font-mono">
            {students.length}
          </p>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Sesi Absensi</span>
            <ClipboardCheck className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums font-mono">
            {sessions.length}
          </p>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Jurnal &amp; Penilaian</span>
            <GraduationCap className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums font-mono">
            {journals.length} <span className="text-sm font-normal text-slate-400">/ {assessments.length}</span>
          </p>
        </div>
      </div>

      {/* Main 2-column Grid: Setup Guide & Today's Schedule */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Panduan Langkah Awal Guru PAI
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Progres kesiapan administrasi: {completedCount} dari 5 langkah selesai
              </p>
            </div>
            <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
              {Math.round((completedCount / 5) * 100)}%
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {checklist.map((item) => (
              <div key={item.step} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  {item.done ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        {item.step}.
                      </span>
                      <span>{item.title}</span>
                      <span className="text-xs font-normal text-slate-400">·</span>
                      <span className={`text-xs font-medium ${item.done ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {item.done ? 'Selesai' : 'Belum diisi'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={item.onAction}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Jadwal Mengajar Hari Ini
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {todayName}, {formatIndonesianDate(todayIso)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              Lihat Semua
            </button>
          </div>

          {todaySchedules.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <CalendarDays className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-700">
                  Tidak ada jadwal mengajar pada hari {todayName}
                </p>
                <p className="text-xs text-slate-500">
                  {schedules.length === 0
                    ? 'Anda belum menambahkan jadwal mingguan.'
                    : 'Buka tab Jadwal Mengajar untuk melihat jadwal hari lainnya.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('jadwal')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
              >
                Kelola Jadwal Mingguan
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 -mx-6">
              {todaySchedules.map((sch) => {
                const schSubject = sch.subject || subjects[0];
                const theme = getSubjectTheme(schSubject, subjects);
                return (
                  <div key={sch.id} className={`px-6 py-4 space-y-2.5 transition-colors ${theme.rowTint}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Kelas {sch.className}
                        </p>
                        <p className={`inline-flex items-center gap-1.5 text-xs font-semibold mt-0.5 ${theme.subTextAccent}`}>
                          <span className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`} aria-hidden="true" />
                          <span>{schSubject}</span>
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          Jam ke-{sch.periodStart}–{sch.periodEnd} · {sch.timeStart}–{sch.timeEnd}
                          {sch.room ? ` · ${sch.room}` : ''}
                        </p>
                      </div>
                    </div>
                    {sch.topicNote && (
                      <p className="text-xs text-slate-600">{sch.topicNote}</p>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('absensi', sch.classId, schSubject)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${theme.softButton}`}
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>Isi Absensi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('jurnal', sch.classId, schSubject)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Tulis Jurnal</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
