import type { Dispatch, SetStateAction } from 'react';
import { Copy, Loader2, Printer } from 'lucide-react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import { ATTENDANCE_LABELS } from '../../types/pai';
import type { AttendanceStatus, ClassRoom } from '../../types/pai';

const STATUS_TEXT_COLOR: Record<AttendanceStatus, string> = {
  H: 'text-emerald-700',
  S: 'text-amber-700',
  I: 'text-sky-700',
  A: 'text-rose-700',
};

interface SessionHeaderPanelProps {
  activeClass: ClassRoom;
  activeSessionId: string;
  activeSubject: string;
  counts: { H: number; S: number; I: number; A: number };
  copyingPrevious: boolean;
  date: string;
  onCopyPreviousAttendance: () => void;
  onMarkAllStatus: (status: AttendanceStatus) => void;
  meetingNumber: string;
  periodRange: string;
  previousSessionLabel: string | null;
  setDate: Dispatch<SetStateAction<string>>;
  setMeetingNumber: Dispatch<SetStateAction<string>>;
  setPeriodRange: Dispatch<SetStateAction<string>>;
  subjectTheme: SubjectTheme;
}

export function SessionHeaderPanel({
  activeClass,
  activeSessionId,
  activeSubject,
  counts,
  copyingPrevious,
  date,
  onCopyPreviousAttendance,
  onMarkAllStatus,
  meetingNumber,
  periodRange,
  previousSessionLabel,
  setDate,
  setMeetingNumber,
  setPeriodRange,
  subjectTheme,
}: SessionHeaderPanelProps) {
  return (
    <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className={`text-base font-semibold ${subjectTheme.textAccent}`}>
          {activeSessionId === 'new'
            ? `Catat Pertemuan Baru · Kelas ${activeClass.name}`
            : `Ubah Pertemuan ke-${meetingNumber} · Kelas ${activeClass.name}`}
        </h3>
        <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
          {activeSubject} · Hadir: {counts.H} · Sakit: {counts.S} · Izin: {counts.I}{' '}
          · Alpa: {counts.A}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => window.print()}
          title="Cetak lembar presensi"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
        >
          <Printer className="w-3.5 h-3.5 text-emerald-700" />
          <span>Cetak</span>
        </button>
        {previousSessionLabel && (
          <button
            type="button"
            onClick={onCopyPreviousAttendance}
            disabled={copyingPrevious}
            title={`Salin presensi dari ${previousSessionLabel}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            {copyingPrevious ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-emerald-700" />
            )}
            <span>{copyingPrevious ? 'Menyalin…' : 'Salin dari Sebelumnya'}</span>
          </button>
        )}
        <div className="flex items-center gap-1" role="group" aria-label="Tandai semua siswa">
          <span className="mr-1 text-xs text-slate-500">Tandai semua:</span>
          {(['H', 'S', 'I', 'A'] as const).map((st) => (
            <button
              key={st}
              type="button"
              title={`Tandai semua ${ATTENDANCE_LABELS[st]}`}
              onClick={() => onMarkAllStatus(st)}
              className={`px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors ${STATUS_TEXT_COLOR[st]}`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>
    </div>

    {/* Row 1: Tanggal, Pertemuan, Jam Pelajaran */}
    <div className="grid sm:grid-cols-3 gap-3">
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full px-3 py-1.5 text-xs sm:text-sm font-mono border border-slate-300 rounded-lg bg-white"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Pertemuan Ke-
        </label>
        <input
          type="number"
          min={1}
          max={200}
          value={meetingNumber}
          onChange={(e) => setMeetingNumber(e.target.value)}
          className="w-full px-3 py-1.5 text-xs sm:text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Jam Pelajaran
        </label>
        <input
          type="text"
          maxLength={30}
          value={periodRange}
          onChange={(e) => setPeriodRange(e.target.value)}
          placeholder="Jam ke 1-3"
          className="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white"
        />
      </div>
    </div>
    </>
  );
}
