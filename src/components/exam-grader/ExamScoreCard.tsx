import { CheckCircle2, XCircle } from 'lucide-react';
import type { ExamScoringMode } from '../../types/pai';

interface ExamScoreCardProps {
  liveStats: {
    total: number;
    correct: number;
    wrong: number;
    blank: number;
    needReview: number;
    score: number;
    passedKkm: boolean;
  };
  parsedKkm: number;
  parsedPoints: number;
  scoringMode: ExamScoringMode;
}

export function ExamScoreCard({
  liveStats,
  parsedKkm,
  parsedPoints,
  scoringMode,
}: ExamScoreCardProps) {
  return (
    <>
{/* Kartu Nilai Akhir & Status KKM */}
<div
  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
    liveStats.passedKkm
      ? 'bg-emerald-50/80 border-emerald-200'
      : 'bg-amber-50/80 border-amber-200'
  }`}
>
  <div>
    <span className="text-xs font-medium text-slate-600 block">Nilai Akhir Ulangan</span>
    <div className="flex items-baseline gap-3 mt-0.5">
      <span className="text-3xl font-bold text-slate-900 tabular-nums">
        {liveStats.score}
      </span>
      <span
        className={`inline-flex items-center gap-1 text-xs font-bold ${
          liveStats.passedKkm ? 'text-emerald-800' : 'text-rose-700'
        }`}
      >
        {liveStats.passedKkm ? (
          <>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>Tuntas (≥ KKM {parsedKkm})</span>
          </>
        ) : (
          <>
            <XCircle className="w-4 h-4 text-rose-600" />
            <span>Remedial (&lt; KKM {parsedKkm})</span>
          </>
        )}
      </span>
    </div>
    <p className="text-[11px] text-slate-600 mt-1 tabular-nums">
      {scoringMode === 'per_question'
        ? `Rumus: ${liveStats.correct} soal benar × ${parsedPoints} poin (maks. 100)`
        : `Rumus: (${liveStats.correct} ÷ ${liveStats.total}) × 100`}
    </p>
  </div>

  <div className="grid grid-cols-3 gap-2 text-center">
    <div className="bg-white/90 border border-black/5 rounded-lg px-3 py-2">
      <span className="text-[10px] text-slate-500 block">Benar</span>
      <span className="text-base font-bold text-emerald-700 tabular-nums">
        {liveStats.correct}
      </span>
    </div>
    <div className="bg-white/90 border border-black/5 rounded-lg px-3 py-2">
      <span className="text-[10px] text-slate-500 block">Salah</span>
      <span className="text-base font-bold text-rose-700 tabular-nums">
        {liveStats.wrong}
      </span>
    </div>
    <div className="bg-white/90 border border-black/5 rounded-lg px-3 py-2">
      <span className="text-[10px] text-slate-500 block">Kosong</span>
      <span className="text-base font-bold text-slate-700 tabular-nums">
        {liveStats.blank}
      </span>
    </div>
  </div>
</div>
    </>
  );
}
