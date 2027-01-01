import { Plus } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { ClassRoom, DayOfWeek } from '../../types/pai';

interface ScheduleHeaderProps {
  classes: ClassRoom[];
  filterClassId: string;
  openNewForm: (presetDay?: DayOfWeek) => void;
  setFilterClassId: Dispatch<SetStateAction<string>>;
}

export function ScheduleHeader({
  classes,
  filterClassId,
  openNewForm,
  setFilterClassId,
}: ScheduleHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Jadwal Mengajar Mingguan</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Langkah 2: Atur jam mengajar per hari, kelas, dan mata pelajaran (Senin–Sabtu).
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        {classes.length > 0 && (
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
        )}
        <button
          type="button"
          disabled={classes.length === 0}
          onClick={() => openNewForm()}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Jadwal</span>
        </button>
      </div>
    </div>
  );
}
