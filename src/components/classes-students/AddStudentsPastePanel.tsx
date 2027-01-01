import type { Dispatch, SetStateAction } from 'react';

interface AddStudentsPastePanelProps {
  bulkText: string;
  defaultGender: 'L' | 'P';
  handleParsePasteToBoxes: () => void;
  setBulkText: Dispatch<SetStateAction<string>>;
  setDefaultGender: Dispatch<SetStateAction<'L' | 'P'>>;
}

export function AddStudentsPastePanel({
  bulkText,
  defaultGender,
  handleParsePasteToBoxes,
  setBulkText,
  setDefaultGender,
}: AddStudentsPastePanelProps) {
  return (
  <div className="space-y-3">
    <p className="text-xs text-slate-600">
      Tempel daftar dari Excel/Word (1 baris = 1 siswa), lalu klik{' '}
      <span className="font-semibold">Pisahkan ke Kotak</span> untuk memeriksa hasil pemisahan NIS, Nama Siswa, dan Jenis Kelamin.
    </p>
    <textarea
      rows={4}
      value={bulkText}
      onChange={(e) => setBulkText(e.target.value)}
      placeholder={`2607001\tAhmad Fauzan\tL\n2607002, Aisyah Putri, P`}
      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
    />
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-xs text-slate-700">
        <span>Jenis kelamin bawaan jika kosong:</span>
        <select
          value={defaultGender}
          onChange={(e) => setDefaultGender(e.target.value as 'L' | 'P')}
          className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-xs"
        >
          <option value="L">Laki-laki (L)</option>
          <option value="P">Perempuan (P)</option>
        </select>
      </div>
      <button
        type="button"
        onClick={handleParsePasteToBoxes}
        disabled={!bulkText.trim()}
        className="px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
      >
        Pisahkan ke Kotak
      </button>
    </div>
  </div>
  );
}
