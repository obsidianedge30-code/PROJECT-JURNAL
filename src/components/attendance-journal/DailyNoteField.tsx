import type { Dispatch, SetStateAction } from 'react';

interface DailyNoteFieldProps {
  savedNotice: { type: 'success' | 'error'; text: string } | null;
  sessionNotes: string;
  setSessionNotes: Dispatch<SetStateAction<string>>;
}

export function DailyNoteField({
  savedNotice,
  sessionNotes,
  setSessionNotes,
}: DailyNoteFieldProps) {
  return (
    <>
    <div>
      <label className="block text-xs font-semibold text-slate-800 mb-1">
        Catatan Pembelajaran Hari Itu (Opsional)
      </label>
      <input
        type="text"
        maxLength={300}
        value={sessionNotes}
        onChange={(e) => setSessionNotes(e.target.value)}
        placeholder="Mis. Pembelajaran di musala; 2 siswa masih perlu pendampingan tajwid."
        className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white"
      />
    </div>

    {savedNotice && (
      <div
        className={`p-3 rounded-lg border text-xs font-medium ${
          savedNotice.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-rose-50 border-rose-200 text-rose-900'
        }`}
      >
        {savedNotice.text}
      </div>
    )}
    </>
  );
}
