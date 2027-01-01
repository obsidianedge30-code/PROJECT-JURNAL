import type { Dispatch, SetStateAction } from 'react';
import type { ExamGradingQuestion, ExamQuestionStatus } from '../../types/pai';

interface ExamQuestionQuickInputProps {
  handleAddBlankQuestionRow: () => void;
  handleQuestionStatusChange: (index: number, nextStatus: ExamQuestionStatus) => void;
  handleQuestionStudentAnswerChange: (index: number, nextAns: string) => void;
  liveStats: {
    total: number;
    correct: number;
    wrong: number;
    blank: number;
    needReview: number;
    score: number;
    passedKkm: boolean;
  };
  manualBlankCount: number;
  manualCorrectCount: number;
  manualTotalQuestions: number;
  questions: ExamGradingQuestion[];
  setManualBlankCount: Dispatch<SetStateAction<number>>;
  setManualCorrectCount: Dispatch<SetStateAction<number>>;
  setManualTotalQuestions: Dispatch<SetStateAction<number>>;
}

export function ExamQuestionQuickInput({
  handleAddBlankQuestionRow,
  handleQuestionStatusChange,
  handleQuestionStudentAnswerChange,
  liveStats,
  manualBlankCount,
  manualCorrectCount,
  manualTotalQuestions,
  questions,
  setManualBlankCount,
  setManualCorrectCount,
  setManualTotalQuestions,
}: ExamQuestionQuickInputProps) {
  return (
    <>
{/* Jika belum ada rincian per nomor, beri input cepat total/benar */}
{questions.length === 0 ? (
  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs font-semibold text-slate-800">
        Ringkasan Hitungan Cepat (atau unggah foto di kiri agar terisi otomatis)
      </p>
      <button
        type="button"
        onClick={handleAddBlankQuestionRow}
        className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
      >
        + Tambah Rincian Per Nomor
      </button>
    </div>
    <div className="grid grid-cols-3 gap-3">
      <div>
        <label className="block text-[11px] font-medium text-slate-600 mb-1">
          Total Soal
        </label>
        <input
          type="number"
          min={1}
          max={200}
          value={manualTotalQuestions}
          onChange={(e) => setManualTotalQuestions(Math.max(1, Number(e.target.value) || 1))}
          className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-slate-600 mb-1">
          Jumlah Benar
        </label>
        <input
          type="number"
          min={0}
          max={manualTotalQuestions}
          value={manualCorrectCount}
          onChange={(e) =>
            setManualCorrectCount(
              Math.min(manualTotalQuestions, Math.max(0, Number(e.target.value) || 0))
            )
          }
          className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-slate-600 mb-1">
          Kosong
        </label>
        <input
          type="number"
          min={0}
          max={Math.max(0, manualTotalQuestions - manualCorrectCount)}
          value={manualBlankCount}
          onChange={(e) => setManualBlankCount(Math.max(0, Number(e.target.value) || 0))}
          className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
        />
      </div>
    </div>
  </div>
) : (
  <div className="space-y-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs font-semibold text-slate-800 tabular-nums">
        Rincian Per Nomor Soal ({questions.length} soal
        {liveStats.needReview > 0 && (
          <span className="text-amber-700"> · {liveStats.needReview} nomor perlu dicek</span>
        )}
        )
      </span>
      <button
        type="button"
        onClick={handleAddBlankQuestionRow}
        className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
      >
        + Tambah Nomor
      </button>
    </div>
    <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-xl">
      <table className="w-full text-left border-collapse text-xs">
        <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 text-slate-600 font-semibold z-10">
          <tr>
            <th className="py-2 px-3 w-12 text-center">No</th>
            <th className="py-2 px-3">Jawaban Siswa</th>
            <th className="py-2 px-3">Kunci / Catatan</th>
            <th className="py-2 px-3 text-right">Status Nilai</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {questions.map((q, idx) => {
            const needsCheck = q.status === 'perlu_cek';
            return (
              <tr
                key={`${q.number}_${idx}`}
                className={needsCheck ? 'bg-amber-50/70' : 'hover:bg-slate-50/70'}
              >
                <td className="py-2 px-3 text-center font-mono tabular-nums font-bold text-slate-600">
                  {q.number}
                </td>
                <td className="py-1.5 px-3">
                  <input
                    type="text"
                    value={q.studentAnswer || ''}
                    onChange={(e) => handleQuestionStudentAnswerChange(idx, e.target.value)}
                    aria-label={`Jawaban siswa nomor ${q.number}`}
                    className="w-24 sm:w-28 px-2 py-1 text-xs font-semibold text-slate-900 bg-white border border-slate-200 focus:border-emerald-500 focus:outline-hidden rounded-md"
                  />
                </td>
                <td className="py-2 px-3 text-slate-600">
                  <span className="font-semibold text-slate-800">{q.correctAnswer || '-'}</span>
                  {needsCheck && (
                    <span className="block text-[11px] font-medium text-amber-800">
                      Perlu Cek Manual
                    </span>
                  )}
                  {q.note && (
                    <span className="block text-[11px] text-slate-400">{q.note}</span>
                  )}
                </td>
                <td className="py-2 px-3 text-right">
                  <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden">
                    {(
                      [
                        { id: 'benar', label: 'Benar', active: 'bg-emerald-700 text-white' },
                        { id: 'salah', label: 'Salah', active: 'bg-rose-600 text-white' },
                        { id: 'kosong', label: 'Kosong', active: 'bg-slate-600 text-white' },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => handleQuestionStatusChange(idx, btn.id)}
                        className={`px-2 py-1 text-[11px] font-semibold transition-colors ${
                          q.status === btn.id
                            ? btn.active
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
)}
    </>
  );
}
