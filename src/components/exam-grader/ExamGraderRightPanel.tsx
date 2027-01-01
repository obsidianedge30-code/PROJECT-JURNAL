import type { Dispatch, SetStateAction } from 'react';
import { CheckCircle2, GraduationCap, Save, XCircle } from 'lucide-react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type {
  ExamGradingQuestion,
  ExamQuestionStatus,
  ExamScoringMode,
  Student,
} from '../../types/pai';

interface ExamGraderRightPanelProps {
  classId: string;
  classStudents: Student[];
  editingRecordId: string | null;
  handleAddBlankQuestionRow: () => void;
  handleQuestionStatusChange: (index: number, nextStatus: ExamQuestionStatus) => void;
  handleQuestionStudentAnswerChange: (index: number, nextAns: string) => void;
  handleSaveRecord: (pushToGradebook: boolean) => void;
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
  parsedKkm: number;
  parsedPoints: number;
  questions: ExamGradingQuestion[];
  saving: boolean;
  scoringMode: ExamScoringMode;
  setManualBlankCount: Dispatch<SetStateAction<number>>;
  setManualCorrectCount: Dispatch<SetStateAction<number>>;
  setManualTotalQuestions: Dispatch<SetStateAction<number>>;
  setStudentId: Dispatch<SetStateAction<string>>;
  setStudentName: Dispatch<SetStateAction<string>>;
  setSummaryNote: Dispatch<SetStateAction<string>>;
  studentId: string;
  studentName: string;
  subjectTheme: SubjectTheme;
  summaryNote: string;
}

export function ExamGraderRightPanel({
  classId,
  classStudents,
  editingRecordId,
  handleAddBlankQuestionRow,
  handleQuestionStatusChange,
  handleQuestionStudentAnswerChange,
  handleSaveRecord,
  liveStats,
  manualBlankCount,
  manualCorrectCount,
  manualTotalQuestions,
  parsedKkm,
  parsedPoints,
  questions,
  saving,
  scoringMode,
  setManualBlankCount,
  setManualCorrectCount,
  setManualTotalQuestions,
  setStudentId,
  setStudentName,
  setSummaryNote,
  studentId,
  studentName,
  subjectTheme,
  summaryNote,
}: ExamGraderRightPanelProps) {
  return (
    <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">2. Hasil Pemeriksaan &amp; Nilai Akhir</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Periksa kembali kecocokan nama siswa dan ubah jawaban atau status tiap nomor bila perlu.
          </p>
        </div>
        {editingRecordId && (
          <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md">
            Tersimpan di Riwayat
          </span>
        )}
      </div>

      {/* Identitas Siswa */}
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Cocokkan dari Daftar Siswa Kelas
          </label>
          <select
            value={studentId}
            onChange={(e) => {
              const nextId = e.target.value;
              setStudentId(nextId);
              const found = classStudents.find((s) => s.id === nextId);
              if (found) setStudentName(found.name);
            }}
            disabled={!classId || classStudents.length === 0}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50"
          >
            <option value="">
              {!classId
                ? '-- Pilih Kelas dahulu (opsional) --'
                : classStudents.length === 0
                  ? 'Belum ada siswa di kelas ini'
                  : '-- Pilih Nama Siswa --'}
            </option>
            {classStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Nama Siswa (Terbaca / Manual) *
          </label>
          <input
            type="text"
            maxLength={80}
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder="Nama siswa yang mengerjakan"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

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

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Catatan Evaluasi Ulangan (Opsional)
        </label>
        <textarea
          rows={2}
          maxLength={600}
          value={summaryNote}
          onChange={(e) => setSummaryNote(e.target.value)}
          placeholder="Catatan hasil ulangan siswa atau bagian yang perlu diulang..."
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSaveRecord(false)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Menyimpan...' : 'Simpan ke Riwayat'}</span>
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSaveRecord(true)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold disabled:opacity-50 rounded-lg ${subjectTheme.solidButton}`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          <span>{saving ? 'Menyimpan...' : 'Simpan & Masukkan ke Daftar Nilai'}</span>
        </button>
      </div>
    </section>
  );
}
