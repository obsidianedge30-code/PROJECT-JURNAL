import type { Dispatch, SetStateAction } from 'react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import type { ClassRoom, TeachingJournal } from '../../types/pai';

interface AttendanceHeaderProps {
  activeClass: ClassRoom | null;
  activeSubject: string;
  classes: ClassRoom[];
  journals: TeachingJournal[];
  onSelectClass: (classId: string) => void;
  onSelectSubject: (subject: string) => void;
  setActiveSessionId: Dispatch<SetStateAction<string>>;
  setSavedNotice: Dispatch<SetStateAction<{ type: 'success' | 'error'; text: string } | null>>;
  setSelectedChapterId: Dispatch<SetStateAction<string>>;
  setSelectedSubIdx: Dispatch<SetStateAction<number | null>>;
  setSubView: Dispatch<SetStateAction<'catat' | 'riwayat' | 'rekap'>>;
  subView: 'catat' | 'riwayat' | 'rekap';
  subjects: string[];
}

export function AttendanceHeader({
  activeClass,
  activeSubject,
  classes,
  journals,
  onSelectClass,
  onSelectSubject,
  setActiveSessionId,
  setSavedNotice,
  setSelectedChapterId,
  setSelectedSubIdx,
  setSubView,
  subView,
  subjects,
}: AttendanceHeaderProps) {
  return (
    <>
    {/* Top Bar */}
    <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Absensi &amp; Jurnal Mengajar Terpadu
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Pilih bab dan sub-materi khusus bab tersebut, tandai kehadiran siswa, lalu simpan absensi sekaligus jurnal dalam satu langkah.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {subView !== 'riwayat' && classes.length > 0 && (
          <select
            value={activeClass?.id || ''}
            onChange={(e) => {
              onSelectClass(e.target.value);
              setActiveSessionId('new');
              setSelectedChapterId('');
              setSelectedSubIdx(null);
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

        <div className="inline-flex p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setSubView('catat')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subView === 'catat'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Catat Pertemuan
          </button>
          <button
            type="button"
            onClick={() => setSubView('riwayat')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subView === 'riwayat'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Riwayat Jurnal ({journals.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('rekap')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subView === 'rekap'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Rekap Siswa
          </button>
        </div>
      </div>
    </div>

    {/* Subject Switcher (for Catat & Rekap) */}
    {subView !== 'riwayat' && (
      <div className="no-print flex flex-wrap items-center gap-2">
        {subjects.map((subj) => {
          const theme = getSubjectTheme(subj, subjects);
          const active = subj === activeSubject;
          return (
            <button
              key={subj}
              type="button"
              onClick={() => {
                onSelectSubject(subj);
                setActiveSessionId('new');
                setSelectedChapterId('');
                setSelectedSubIdx(null);
                setSavedNotice(null);
              }}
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
    )}
    </>
  );
}
