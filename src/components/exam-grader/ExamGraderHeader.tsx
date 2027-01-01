import { GraduationCap, Plus } from 'lucide-react';
import { getSubjectTheme } from '../../lib/subjectTheme';

interface ExamGraderHeaderProps {
  activeSubject: string;
  classId: string;
  errorMsg: string | null;
  handleResetForm: () => void;
  noticeMsg: string | null;
  onNavigateToGradebook: (classId?: string, subject?: string) => void;
  onSelectSubject: (subject: string) => void;
  subjects: string[];
}

export function ExamGraderHeader({
  activeSubject,
  classId,
  errorMsg,
  handleResetForm,
  noticeMsg,
  onNavigateToGradebook,
  onSelectSubject,
  subjects,
}: ExamGraderHeaderProps) {
  return (
    <>
  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
    <div>
      <h2 className="text-xl font-bold text-slate-900">Ruang Periksa Ulangan (Foto Lembar Jawaban)</h2>
      <p className="text-sm text-slate-500 mt-0.5">
        Unggah kunci jawaban satu kali agar otomatis terbawa untuk seluruh siswa, lalu foto lembar jawaban untuk dinilai presisi.
      </p>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleResetForm}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Lembar Baru</span>
      </button>
      <button
        type="button"
        onClick={() => onNavigateToGradebook(classId || undefined, activeSubject)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
      >
        <GraduationCap className="w-3.5 h-3.5" />
        <span>Buka Daftar Nilai</span>
      </button>
    </div>
  </div>

  {/* Subject Switcher */}
  <div className="flex flex-wrap items-center gap-2">
    {subjects.map((subj) => {
      const theme = getSubjectTheme(subj, subjects);
      const active = subj === activeSubject;
      return (
        <button
          key={subj}
          type="button"
          onClick={() => onSelectSubject(subj)}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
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

  {errorMsg && (
    <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-800">
      {errorMsg}
    </div>
  )}

  {noticeMsg && (
    <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800">
      {noticeMsg}
    </div>
  )}
    </>
  );
}
