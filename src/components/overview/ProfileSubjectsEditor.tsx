import type { Dispatch, SetStateAction } from 'react';
import { getSubjectTheme } from '../../lib/subjectTheme';

interface ProfileSubjectsEditorProps {
  setSubjectsDraft: Dispatch<SetStateAction<string[]>>;
  subjectsDraft: string[];
}

export function ProfileSubjectsEditor({
  setSubjectsDraft,
  subjectsDraft,
}: ProfileSubjectsEditorProps) {
  return (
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
  );
}
