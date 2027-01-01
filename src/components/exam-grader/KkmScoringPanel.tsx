import type { Dispatch, SetStateAction } from 'react';
import type { ExamScoringMode } from '../../types/pai';

interface KkmScoringPanelProps {
  kkmInput: string;
  pointsInput: string;
  questionCountHintInput: string;
  scoringMode: ExamScoringMode;
  setKkmInput: Dispatch<SetStateAction<string>>;
  setPointsInput: Dispatch<SetStateAction<string>>;
  setQuestionCountHintInput: Dispatch<SetStateAction<string>>;
  setScoringMode: Dispatch<SetStateAction<ExamScoringMode>>;
}

export function KkmScoringPanel({
  kkmInput,
  pointsInput,
  questionCountHintInput,
  scoringMode,
  setKkmInput,
  setPointsInput,
  setQuestionCountHintInput,
  setScoringMode,
}: KkmScoringPanelProps) {
  return (
    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1">Batas KKM</label>
          <input
            type="number"
            min={0}
            max={100}
            value={kkmInput}
            onChange={(e) => setKkmInput(e.target.value)}
            className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1">
            Jumlah Soal <span className="font-normal text-slate-500">(Opsional)</span>
          </label>
          <input
            type="number"
            min={1}
            max={200}
            value={questionCountHintInput}
            onChange={(e) => setQuestionCountHintInput(e.target.value)}
            placeholder="Otomatis dari kunci/foto"
            className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-800 mb-1.5">
          Cara Hitung Nilai
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setScoringMode('per_question')}
            className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors ${
              scoringMode === 'per_question'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Nilai per 1 Soal Benar
          </button>
          <button
            type="button"
            onClick={() => setScoringMode('auto_100')}
            className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors ${
              scoringMode === 'auto_100'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Otomatis Skala 100
          </button>
        </div>
      </div>

      {scoringMode === 'per_question' ? (
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Poin per 1 Soal Benar (Maksimal total nilai 100)
          </label>
          <input
            type="number"
            min={0.5}
            max={100}
            step="0.5"
            value={pointsInput}
            onChange={(e) => setPointsInput(e.target.value)}
            className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
          />
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            Contoh: jika 10 soal dan poin per soal = 10, benar 8 soal bernilai 80.
          </p>
        </div>
      ) : (
        <p className="text-[11px] text-slate-600">
          Nilai dihitung otomatis: (Jumlah Benar ÷ Total Soal) × 100.
        </p>
      )}
    </div>
  );
}
