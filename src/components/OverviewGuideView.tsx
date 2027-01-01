import { useState } from 'react';
import { saveTeacherProfile, seedSampleWorkspace } from '../lib/firestoreService';
import { OverviewHero } from './overview/OverviewHero';
import { OverviewKpiStrip } from './overview/OverviewKpiStrip';
import { ProfileEditorForm } from './overview/ProfileEditorForm';
import { SetupGuidePanel, type ChecklistItem } from './overview/SetupGuidePanel';
import { TodaySchedulePanel } from './overview/TodaySchedulePanel';
import { getTodayIsoDate } from '../lib/validation';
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

  const checklist: ChecklistItem[] = [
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
      title: 'Catat Absensi & Jurnal Mengajar',
      desc: 'Tandai kehadiran siswa (H/S/I/A) sekaligus pilih Bab & Sub-Materi ajar dalam satu layar agar absensi dan jurnal otomatis tersimpan selaras.',
      done: sessions.length > 0 || journals.length > 0,
      actionLabel: 'Buka Absensi & Jurnal',
      onAction: () => onNavigate('jurnal'),
    },
    {
      step: '05',
      title: 'Isi Daftar Nilai Siswa',
      desc: 'Buat kolom nilai (Formatif, Sumatif, Praktik Ibadah) untuk memantau ketuntasan KKTP per kelas.',
      done: assessments.length > 0,
      actionLabel: 'Buka Daftar Nilai',
      onAction: () => onNavigate('nilai'),
    },
  ];

  const completedCount = checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-8">
      {/* Top Hero / Orientation Strip */}
      <OverviewHero
        classes={classes}
        feedback={feedback}
        handleSeedSample={handleSeedSample}
        onNavigate={onNavigate}
        openProfileEditor={openProfileEditor}
        profile={profile}
        seeding={seeding}
        subjects={subjects}
        userDisplayName={userDisplayName}
      />

      {/* Inline Profile Editor */}
      {editingProfile && (
        <ProfileEditorForm
          academicYear={academicYear}
          handleSaveProfile={handleSaveProfile}
          kktp={kktp}
          name={name}
          nip={nip}
          savingProfile={savingProfile}
          schoolName={schoolName}
          semester={semester}
          setAcademicYear={setAcademicYear}
          setEditingProfile={setEditingProfile}
          setKktp={setKktp}
          setName={setName}
          setNip={setNip}
          setSchoolName={setSchoolName}
          setSemester={setSemester}
          setSubjectsDraft={setSubjectsDraft}
          subjectsDraft={subjectsDraft}
        />
      )}

      {/* Summary KPI Strip */}
      <OverviewKpiStrip
        assessments={assessments}
        classes={classes}
        journals={journals}
        sessions={sessions}
        students={students}
      />

      {/* Main 2-column Grid: Setup Guide & Today's Schedule */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <SetupGuidePanel
          checklist={checklist}
          completedCount={completedCount}
        />

        <TodaySchedulePanel
          onNavigate={onNavigate}
          schedules={schedules}
          subjects={subjects}
          todayIso={todayIso}
          todayName={todayName}
          todaySchedules={todaySchedules}
        />
      </div>
    </div>
  );
}
