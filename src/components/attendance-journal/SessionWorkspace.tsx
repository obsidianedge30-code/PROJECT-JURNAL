import type { Dispatch, SetStateAction } from 'react';
import { BookOpen, Copy, FileText, Loader2, Printer, Save, Sparkles } from 'lucide-react';
import type { ChapterSubMaterialItem } from '../../lib/curriculumHelpers';
import type { SubjectTheme } from '../../lib/subjectTheme';
import { ATTENDANCE_LABELS } from '../../types/pai';
import type {
  AttendanceStatus,
  ClassRoom,
  CurriculumItem,
  Student,
  Textbook,
} from '../../types/pai';

const STATUS_TEXT_COLOR: Record<AttendanceStatus, string> = {
  H: 'text-emerald-700',
  S: 'text-amber-700',
  I: 'text-sky-700',
  A: 'text-rose-700',
};

interface SessWorkspaceProps {
  activeClass: ClassRoom;
  activeSessionId: string;
  activeSubject: string;
  applySubMaterial: (ch: CurriculumItem, zeroIndex: number, planItem?: ChapterSubMaterialItem) => void;
  availableChapters: CurriculumItem[];
  chapterSubPlan: ChapterSubMaterialItem[];
  classStudents: Student[];
  counts: { H: number; S: number; I: number; A: number };
  copyingPrevious: boolean;
  date: string;
  onCopyPreviousAttendance: () => void;
  onMarkAllStatus: (status: AttendanceStatus) => void;
  handleSaveUnified: (alsoSaveJournal: boolean) => void;
  handleSelectChapter: (chapterId: string) => void;
  loadingEntries: boolean;
  meetingNumber: string;
  nextTopic: string;
  noteMap: Record<string, string>;
  periodRange: string;
  previousSessionLabel: string | null;
  savedNotice: { type: 'success' | 'error'; text: string } | null;
  saving: boolean;
  selectedBook: Textbook | null;
  selectedChapter: CurriculumItem | null;
  selectedChapterId: string;
  selectedSubIdx: number | null;
  sessionNotes: string;
  setDate: Dispatch<SetStateAction<string>>;
  setMeetingNumber: Dispatch<SetStateAction<string>>;
  setNoteMap: Dispatch<SetStateAction<Record<string, string>>>;
  setPeriodRange: Dispatch<SetStateAction<string>>;
  setSessionNotes: Dispatch<SetStateAction<string>>;
  setStatusMap: Dispatch<SetStateAction<Record<string, AttendanceStatus>>>;
  statusMap: Record<string, AttendanceStatus>;
  subjectTheme: SubjectTheme;
  topic: string;
}

export function SessionWorkspace({
  activeClass,
  activeSessionId,
  activeSubject,
  applySubMaterial,
  availableChapters,
  chapterSubPlan,
  classStudents,
  counts,
  copyingPrevious,
  date,
  onCopyPreviousAttendance,
  onMarkAllStatus,
  handleSaveUnified,
  handleSelectChapter,
  loadingEntries,
  meetingNumber,
  nextTopic,
  noteMap,
  periodRange,
  previousSessionLabel,
  savedNotice,
  saving,
  selectedBook,
  selectedChapter,
  selectedChapterId,
  selectedSubIdx,
  sessionNotes,
  setDate,
  setMeetingNumber,
  setNoteMap,
  setPeriodRange,
  setSessionNotes,
  setStatusMap,
  statusMap,
  subjectTheme,
  topic,
}: SessWorkspaceProps) {
  return (
    <section className={`lg:col-span-8 bg-white border rounded-xl overflow-hidden ${subjectTheme.borderTint}`}>
      <div
        className={`p-5 border-b space-y-4 ${subjectTheme.surfaceTint} ${subjectTheme.headerBorderTint}`}
      >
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

        {/* STRICT BAB -> SUB-MATERI CASCADING PICKER */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="text-xs font-bold text-slate-900">
                Pilih Bab &amp; Sub-Materi Buku Ajar (Kelas {activeClass.gradeLevel})
              </span>
            </div>
            {selectedBook && (
              <span className="text-[11px] font-medium text-slate-600">
                Buku: {selectedBook.title}
                {selectedChapter?.pageRange ? ` · ${selectedChapter.pageRange}` : ''}
              </span>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                1. Pilih Bab ({activeSubject})
              </label>
              <select
                value={selectedChapterId}
                onChange={(e) => handleSelectChapter(e.target.value)}
                className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
              >
                <option value="">-- Pilih Bab Resmi --</option>
                {availableChapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.kdCode ? `${ch.kdCode}: ` : ''}
                    {ch.topicTitle} (Sem {ch.semester} · {ch.allocationJp} JP)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                2. Pilih Sub-Materi {selectedChapter ? `(${selectedChapter.kdCode || 'Bab Terpilih'})` : ''}
              </label>
              {selectedChapter ? (
                <select
                  value={selectedSubIdx === null ? '' : String(selectedSubIdx)}
                  onChange={(e) => {
                    const idx = Number(e.target.value);
                    if (!Number.isNaN(idx) && chapterSubPlan[idx]) {
                      applySubMaterial(selectedChapter, idx, chapterSubPlan[idx]);
                    }
                  }}
                  className="w-full px-3 py-2 text-xs font-medium border border-emerald-400 rounded-lg bg-emerald-50/40 text-slate-900"
                >
                  {chapterSubPlan.map((p, idx) => (
                    <option key={p.index} value={idx}>
                      Pertemuan {p.index}: {p.label}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="px-3 py-2 text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg bg-slate-50">
                  Pilih Bab terlebih dahulu untuk menampilkan sub-materi bab tersebut.
                </div>
              )}
            </div>
          </div>

          {/* Exclusive sub-materials button strip for the chosen Bab */}
          {selectedChapter && chapterSubPlan.length > 0 && (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                <span>
                  Sub-Materi Khusus {selectedChapter.kdCode || selectedChapter.topicTitle} (klik untuk menerapkan ke Absensi &amp; Jurnal):
                </span>
              </p>
              <div className="grid sm:grid-cols-2 gap-2">
                {chapterSubPlan.map((plan, idx) => {
                  const active = selectedSubIdx === idx;
                  return (
                    <button
                      key={plan.index}
                      type="button"
                      onClick={() => applySubMaterial(selectedChapter, idx, plan)}
                      className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                        active
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                          : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="font-mono text-[11px] text-emerald-800 font-bold">
                        {plan.index}.{' '}
                      </span>
                      <span>{plan.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {topic && (
            <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                <strong className="text-slate-800">Materi terpilih:</strong> {topic}
              </span>
              {nextTopic && (
                <span className="text-slate-500">· Lanjutan: {nextTopic}</span>
              )}
            </div>
          )}
        </div>

        {/* Single optional daily note */}
        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1">
            Catatan Pembelajaran Hari Itu (Opsional)
          </label>
          <input
            type="text"
            maxLength={300}
            value={sessionNotes}
            onChange={(e) => setSessionNotes(e.target.value)}
            placeholder="Mis. Pembelajaran di musala; 2 siswa masih perlu pendampingan tajwid."
            className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white"
          />
        </div>

        {savedNotice && (
          <div
            className={`p-3 rounded-lg border text-xs font-medium ${
              savedNotice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {savedNotice.text}
          </div>
        )}
      </div>

      {/* Attendance Roll Call Table */}
      {loadingEntries ? (
        <div className="p-8 text-center text-sm text-slate-500">
          Memuat daftar kehadiran...
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                <th className="py-2.5 px-4 w-12 text-right">No</th>
                <th className="py-2.5 px-4">Nama Siswa</th>
                <th className="py-2.5 px-4">Status Kehadiran</th>
                <th className="py-2.5 px-4 w-44">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {classStudents.map((stu, idx) => {
                const currentStatus = statusMap[stu.id] || 'H';
                return (
                  <tr key={stu.id} className="hover:bg-slate-50/60">
                    <td className="py-2 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-4 font-medium text-slate-900">{stu.name}</td>
                    <td className="py-2 px-4">
                      <div className="inline-flex items-center gap-1">
                        {(['H', 'S', 'I', 'A'] as AttendanceStatus[]).map((st) => {
                          const selected = currentStatus === st;
                          const activeStyles: Record<AttendanceStatus, string> = {
                            H: 'bg-emerald-700 text-white border-emerald-700',
                            S: 'bg-amber-600 text-white border-amber-600',
                            I: 'bg-sky-700 text-white border-sky-700',
                            A: 'bg-rose-700 text-white border-rose-700',
                          };
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                setStatusMap((prev) => ({ ...prev, [stu.id]: st }))
                              }
                              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                selected
                                  ? activeStyles[st]
                                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {ATTENDANCE_LABELS[st]}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-2 px-4">
                      <input
                        type="text"
                        maxLength={200}
                        value={noteMap[stu.id] || ''}
                        onChange={(e) =>
                          setNoteMap((prev) => ({ ...prev, [stu.id]: e.target.value }))
                        }
                        placeholder="Catatan..."
                        className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-md"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Unified Action Footer */}
      <div className="p-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSaveUnified(false)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Simpan Absensi Saja</span>
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSaveUnified(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors disabled:opacity-50"
        >
          <FileText className="w-4 h-4" />
          <span>
            {saving ? 'Menyimpan...' : 'Simpan Absensi & Jurnal Sekaligus'}
          </span>
        </button>
      </div>
    </section>
  );
}
