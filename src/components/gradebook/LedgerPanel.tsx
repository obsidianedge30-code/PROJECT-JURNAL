import type { Dispatch, SetStateAction } from 'react';
import { Download, Save, Trash2 } from 'lucide-react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { Assessment, ClassRoom, Student } from '../../types/pai';

interface LedgerPanelProps {
  activeClass: ClassRoom;
  activeSubject: string;
  classAssessments: Assessment[];
  classStudents: Student[];
  computeAverage: (studentId: string) => number | null;
  deletingAssessmentId: string | null;
  draftScores: Record<string, string>;
  handleDeleteAssessment: (assessmentId: string) => void;
  handleExportCsv: () => void;
  handleSaveScores: () => void;
  kktp: number;
  loadingGrades: boolean;
  savedNotice: string | null;
  savingGrades: boolean;
  setDraftScores: Dispatch<SetStateAction<Record<string, string>>>;
  subjectTheme: SubjectTheme;
}

export function LedgerPanel({
  activeClass,
  activeSubject,
  classAssessments,
  classStudents,
  computeAverage,
  deletingAssessmentId,
  draftScores,
  handleDeleteAssessment,
  handleExportCsv,
  handleSaveScores,
  kktp,
  loadingGrades,
  savedNotice,
  savingGrades,
  setDraftScores,
  subjectTheme,
}: LedgerPanelProps) {
  return (
    <div className={`bg-white border rounded-xl overflow-hidden ${subjectTheme.borderTint}`}>
      <div className={`p-5 border-b flex flex-wrap items-center justify-between gap-4 ${subjectTheme.surfaceTint} ${subjectTheme.headerBorderTint}`}>
        <div>
          <h3 className={`text-base font-semibold inline-flex items-center gap-2 ${subjectTheme.textAccent}`}>
            <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${subjectTheme.swatchBg}`} aria-hidden="true" />
            <span>Leger Nilai Kelas {activeClass.name} · {activeSubject}</span>
          </h3>
          <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
            {classStudents.length} siswa · {classAssessments.length} kolom penilaian
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={classAssessments.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh CSV</span>
          </button>
          <button
            type="button"
            onClick={handleSaveScores}
            disabled={savingGrades || classAssessments.length === 0}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap ${subjectTheme.solidButton}`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingGrades ? 'Menyimpan...' : 'Simpan Nilai'}</span>
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="mx-5 mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-medium text-emerald-800">
          {savedNotice}
        </div>
      )}

      {loadingGrades ? (
        <div className="p-8 text-center text-sm text-slate-500">Memuat daftar nilai...</div>
      ) : classAssessments.length === 0 ? (
        <div className="p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700">
            Belum ada kolom penilaian {activeSubject} untuk Kelas {activeClass.name}
          </p>
          <p className="text-xs text-slate-500">
            Klik &ldquo;Tambah Kolom Nilai&rdquo; di atas untuk membuat penilaian Formatif, Sumatif, atau Praktik Ibadah.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-12 text-right">No</th>
                <th className="py-3 px-4 min-w-[180px]">Nama Siswa</th>
                {classAssessments.map((ass) => (
                  <th key={ass.id} className="py-3 px-3 min-w-[140px]">
                    <div className="flex items-start justify-between gap-1">
                      <div>
                        <div className="text-slate-900 font-semibold leading-snug">
                          {ass.title}
                        </div>
                        <div className="text-[11px] font-normal text-slate-500 mt-0.5 tabular-nums">
                          {ass.category} · Bobot {ass.weight}%
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={deletingAssessmentId === ass.id}
                        onClick={() => handleDeleteAssessment(ass.id)}
                        aria-label={`Hapus ${ass.title}`}
                        className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
                <th className="py-3 px-4 text-right w-24">Rata-rata</th>
                <th className="py-3 px-4 w-36">Ketuntasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {classStudents.map((stu, idx) => {
                const avg = computeAverage(stu.id);
                const isPass = avg !== null && avg >= kktp;
                return (
                  <tr key={stu.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{stu.name}</td>
                    {classAssessments.map((ass) => {
                      const key = `${ass.id}_${stu.id}`;
                      return (
                        <td key={ass.id} className="py-2 px-3">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step="0.5"
                            value={draftScores[key] ?? ''}
                            onChange={(e) =>
                              setDraftScores((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }))
                            }
                            placeholder="0-100"
                            className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums text-right border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                          />
                        </td>
                      );
                    })}
                    <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {avg !== null ? avg.toFixed(1) : '-'}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-medium">
                      {avg === null ? (
                        <span className="text-slate-400">Belum dinilai</span>
                      ) : isPass ? (
                        <span className="text-emerald-700">Tuntas</span>
                      ) : (
                        <span className="text-amber-700">Perlu Bimbingan</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
