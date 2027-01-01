import type { Dispatch, SetStateAction } from 'react';
import { Plus } from 'lucide-react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { ClassRoom } from '../../types/pai';

interface GradebookHeaderProps {
  activeClass: ClassRoom | null;
  activeSubject: string;
  classes: ClassRoom[];
  kktp: number;
  onSelectClass: (classId: string) => void;
  setSavedNotice: Dispatch<SetStateAction<string | null>>;
  setShowAddForm: Dispatch<SetStateAction<boolean>>;
  subjectTheme: SubjectTheme;
}

export function GradebookHeader({
  activeClass,
  activeSubject,
  classes,
  kktp,
  onSelectClass,
  setSavedNotice,
  setShowAddForm,
  subjectTheme,
}: GradebookHeaderProps) {
  return (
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
  );
}
