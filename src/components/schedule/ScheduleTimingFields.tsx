import type { Dispatch, SetStateAction } from 'react';

interface ScheduleTimingFieldsProps {
  periodEnd: string;
  periodStart: string;
  setPeriodEnd: Dispatch<SetStateAction<string>>;
  setPeriodStart: Dispatch<SetStateAction<string>>;
  setTimeEnd: Dispatch<SetStateAction<string>>;
  setTimeStart: Dispatch<SetStateAction<string>>;
  timeEnd: string;
  timeStart: string;
}

export function ScheduleTimingFields({
  periodEnd,
  periodStart,
  setPeriodEnd,
  setPeriodStart,
  setTimeEnd,
  setTimeStart,
  timeEnd,
  timeStart,
}: ScheduleTimingFieldsProps) {
  return (
    <>
  <div>
    <label className="block text-xs font-medium text-slate-700 mb-1.5">
      Jam Pelajaran (Ke-)
    </label>
    <div className="flex items-center gap-2">
      <input
        type="number"
        min={1}
        max={14}
        value={periodStart}
        onChange={(e) => setPeriodStart(e.target.value)}
        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
      />
      <span className="text-slate-400">–</span>
      <input
        type="number"
        min={1}
        max={14}
        value={periodEnd}
        onChange={(e) => setPeriodEnd(e.target.value)}
        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
      />
    </div>
  </div>
  <div>
    <label className="block text-xs font-medium text-slate-700 mb-1.5">
      Rentang Waktu (WIB/WITA/WIT)
    </label>
    <div className="flex items-center gap-2">
      <input
        type="time"
        value={timeStart}
        onChange={(e) => setTimeStart(e.target.value)}
        className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
      />
      <span className="text-slate-400">–</span>
      <input
        type="time"
        value={timeEnd}
        onChange={(e) => setTimeEnd(e.target.value)}
        className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
      />
    </div>
  </div>
    </>
  );
}
