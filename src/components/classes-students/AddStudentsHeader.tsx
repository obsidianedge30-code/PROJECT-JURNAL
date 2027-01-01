import type { Dispatch, SetStateAction } from 'react';
import type { ClassRoom } from '../../types/pai';

interface AddStudentsHeaderProps {
  activeClass: ClassRoom;
  inputMode: 'grid' | 'paste';
  setInputMode: Dispatch<SetStateAction<'grid' | 'paste'>>;
}

export function AddStudentsHeader({
  activeClass,
  inputMode,
  setInputMode,
}: AddStudentsHeaderProps) {
  return (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div>
      <h4 className="text-xs font-semibold text-slate-900">
        Input Data Siswa Kelas {activeClass.name}
      </h4>
      <p className="text-xs text-slate-500 mt-0.5">
        Isi NIS, Nama Siswa, dan Jenis Kelamin pada kotak terpisah masing-masing.
      </p>
    </div>
    <div className="inline-flex p-1 bg-slate-200/80 rounded-lg self-start">
      <button
        type="button"
        onClick={() => setInputMode('grid')}
        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
          inputMode === 'grid'
            ? 'bg-white text-slate-900 shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        Isi per Kotak
      </button>
      <button
        type="button"
        onClick={() => setInputMode('paste')}
        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
          inputMode === 'paste'
            ? 'bg-white text-slate-900 shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        Tempel dari Excel
      </button>
    </div>
  </div>
  );
}
