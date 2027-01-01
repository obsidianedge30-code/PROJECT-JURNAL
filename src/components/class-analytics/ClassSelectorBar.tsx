import type { Dispatch, SetStateAction } from 'react';
import { FileText, GraduationCap } from 'lucide-react';
import type { ClassRoom, WorkspaceTab } from '../../types/pai';

interface ClassSelectorBarProps {
  activeClassId: string;
  activeSubject: string;
  classes: ClassRoom[];
  onNavigateTab: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
  onSelectClass: (classId: string) => void;
  setActiveClassId: Dispatch<SetStateAction<string>>;
}

export function ClassSelectorBar({
  activeClassId,
  activeSubject,
  classes,
  onNavigateTab,
  onSelectClass,
  setActiveClassId,
}: ClassSelectorBarProps) {
  return (
<div className="p-4 bg-white border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-xs">
  <div className="flex items-center gap-3">
    <span className="text-xs font-semibold text-slate-600">Pilih Kelas yang Dianalisis:</span>
    <select
      value={activeClassId}
      onChange={(e) => {
        setActiveClassId(e.target.value);
        onSelectClass(e.target.value);
      }}
      className="px-3 py-1.5 text-sm font-bold border border-slate-300 rounded-lg bg-white text-slate-900"
    >
      {classes.map((c) => (
        <option key={c.id} value={c.id}>
          Kelas {c.name} (Tingkat {c.gradeLevel})
        </option>
      ))}
    </select>
  </div>

  <div className="flex items-center gap-2">
    <button
      type="button"
      onClick={() => onNavigateTab('nilai', activeClassId, activeSubject)}
      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
    >
      <GraduationCap className="w-3.5 h-3.5 text-slate-600" />
      <span>Buka Nilai</span>
    </button>
    <button
      type="button"
      onClick={() => onNavigateTab('jurnal', activeClassId, activeSubject)}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
    >
      <FileText className="w-3.5 h-3.5" />
      <span>Buka Absensi &amp; Jurnal</span>
    </button>
  </div>
</div>
  );
}
