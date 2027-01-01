import type { Dispatch, SetStateAction } from 'react';
import { GraduationCap, Save } from 'lucide-react';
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

import { ExamQuestionQuickInput } from './ExamQuestionQuickInput';
import { ExamScoreCard } from './ExamScoreCard';
import { ExamStudentIdentity } from './ExamStudentIdentity';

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

      <ExamStudentIdentity
        classId={classId}
        classStudents={classStudents}
        setStudentId={setStudentId}
        setStudentName={setStudentName}
        studentId={studentId}
        studentName={studentName}
      />

      <ExamScoreCard
        liveStats={liveStats}
        parsedKkm={parsedKkm}
        parsedPoints={parsedPoints}
        scoringMode={scoringMode}
      />

      <ExamQuestionQuickInput
        handleAddBlankQuestionRow={handleAddBlankQuestionRow}
        handleQuestionStatusChange={handleQuestionStatusChange}
        handleQuestionStudentAnswerChange={handleQuestionStudentAnswerChange}
        liveStats={liveStats}
        manualBlankCount={manualBlankCount}
        manualCorrectCount={manualCorrectCount}
        manualTotalQuestions={manualTotalQuestions}
        questions={questions}
        setManualBlankCount={setManualBlankCount}
        setManualCorrectCount={setManualCorrectCount}
        setManualTotalQuestions={setManualTotalQuestions}
      />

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
