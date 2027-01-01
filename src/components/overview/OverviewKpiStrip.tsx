import { BookOpen, ClipboardCheck, GraduationCap, Users } from 'lucide-react';
import type { Assessment, AttendanceSession, ClassRoom, Student, TeachingJournal } from '../../types/pai';

interface OverviewKpiStripProps {
  assessments: Assessment[];
  classes: ClassRoom[];
  journals: TeachingJournal[];
  sessions: AttendanceSession[];
  students: Student[];
}

export function OverviewKpiStrip({
  assessments,
  classes,
  journals,
  sessions,
  students,
}: OverviewKpiStripProps) {
  return (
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
  );
}
