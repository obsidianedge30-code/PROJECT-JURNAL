import { Pencil, Trash2 } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { ClassRoom, Student } from '../../types/pai';

interface ClassSelectorListProps {
  actionError: string | null;
  activeClass: ClassRoom | null;
  classes: ClassRoom[];
  confirmDeleteClassId: string | null;
  deletingClassId: string | null;
  handleDeleteClass: (cls: ClassRoom) => void;
  onSelectClass: (classId: string) => void;
  openEditClass: (cls: ClassRoom) => void;
  setConfirmDeleteClassId: Dispatch<SetStateAction<string | null>>;
  students: Student[];
}

export function ClassSelectorList({
  actionError,
  activeClass,
  classes,
  confirmDeleteClassId,
  deletingClassId,
  handleDeleteClass,
  onSelectClass,
  openEditClass,
  setConfirmDeleteClassId,
  students,
}: ClassSelectorListProps) {
  return (
    <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
        <h3 className="text-xs font-semibold text-slate-600">
          Pilih Kelas ({classes.length})
        </h3>
      </div>
      {actionError && (
        <div className="m-3 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
          {actionError}
        </div>
      )}
      <div className="divide-y divide-slate-100">
        {classes.map((cls) => {
          const isActive = cls.id === activeClass?.id;
          const count = students.filter((s) => s.classId === cls.id).length;
          const isConfirming = confirmDeleteClassId === cls.id;
          const isDeleting = deletingClassId === cls.id;
          return (
            <div
              key={cls.id}
              className={`p-4 space-y-2.5 transition-colors ${
                isActive ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectClass(cls.id)}
                  className="text-left min-w-0 flex-1"
                >
                  <p className={`text-sm font-semibold ${isActive ? 'text-emerald-800' : 'text-slate-900'}`}>
                    Kelas {cls.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    Tingkat {cls.gradeLevel} · {count} siswa
                    {cls.homeroomTeacher ? ` · ${cls.homeroomTeacher}` : ''}
                  </p>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => openEditClass(cls)}
                    aria-label={`Ubah ${cls.name}`}
                    className="p-2 text-slate-400 hover:text-slate-700 disabled:opacity-40 rounded-lg"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(deletingClassId)}
                    onClick={() =>
                      setConfirmDeleteClassId((prev) =>
                        prev === cls.id ? null : cls.id
                      )
                    }
                    aria-label={`Hapus ${cls.name}`}
                    className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {isConfirming && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 text-xs">
                  <span className="text-rose-700 font-medium">
                    Hapus kelas &amp; datanya?
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => setConfirmDeleteClassId(null)}
                      className="px-2.5 py-1 text-slate-600 hover:text-slate-900 rounded"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => handleDeleteClass(cls)}
                      className="px-2.5 py-1 font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded whitespace-nowrap"
                    >
                      {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
