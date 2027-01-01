import type { Dispatch, SetStateAction } from 'react';
import { Plus } from 'lucide-react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import { formatIndonesianDate } from '../../lib/validation';
import type { AttendanceSession, ClassRoom, TeachingJournal } from '../../types/pai';

interface SessSidebarProps {
  activeClass: ClassRoom;
  activeSessionId: string;
  activeSubject: string;
  classSessions: AttendanceSession[];
  confirmDeleteSessionId: string | null;
  deletingSessionId: string | null;
  handleDeleteSession: (sessionId: string) => void;
  journals: TeachingJournal[];
  resetFormFieldsForNew: () => void;
  setActiveSessionId: Dispatch<SetStateAction<string>>;
  setConfirmDeleteSessionId: Dispatch<SetStateAction<string | null>>;
  setSavedNotice: Dispatch<SetStateAction<{ type: 'success' | 'error'; text: string } | null>>;
  subjectTheme: SubjectTheme;
}

export function SessionSidebar({
  activeClass,
  activeSessionId,
  activeSubject,
  classSessions,
  confirmDeleteSessionId,
  deletingSessionId,
  handleDeleteSession,
  journals,
  resetFormFieldsForNew,
  setActiveSessionId,
  setConfirmDeleteSessionId,
  setSavedNotice,
  subjectTheme,
}: SessSidebarProps) {
  return (
    <aside className={`lg:col-span-4 bg-white border rounded-xl overflow-hidden ${subjectTheme.borderTint}`}>
      <div
        className={`p-4 border-b flex items-center justify-between gap-2 ${subjectTheme.surfaceTint} ${subjectTheme.headerBorderTint}`}
      >
        <h3 className={`text-xs font-semibold ${subjectTheme.textAccent}`}>
          Riwayat Pertemuan ({classSessions.length})
        </h3>
        <button
          type="button"
          onClick={() => {
            setActiveSessionId('new');
            resetFormFieldsForNew();
            setSavedNotice(null);
          }}
          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${subjectTheme.solidButton}`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Pertemuan Baru</span>
        </button>
      </div>

      <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
        {classSessions.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            Belum ada pertemuan tercatat untuk {activeSubject} Kelas {activeClass.name}.
          </div>
        ) : (
          classSessions.map((ses) => {
            const active = ses.id === activeSessionId;
            const isConfirming = confirmDeleteSessionId === ses.id;
            const isDeleting = deletingSessionId === ses.id;
            const hasSyncedJournal = journals.some((j) => j.id === `jrn_${ses.id}`);
            return (
              <div
                key={ses.id}
                className={`p-4 transition-colors space-y-2 ${
                  active ? subjectTheme.activeListRow : 'hover:bg-slate-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveSessionId(ses.id);
                    setSavedNotice(null);
                  }}
                  className="w-full text-left space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        active ? subjectTheme.textAccent : 'text-slate-900'
                      }`}
                    >
                      Pertemuan ke-{ses.meetingNumber} {active && '(Diedit)'}
                    </span>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {formatIndonesianDate(ses.date)}
                    </span>
                  </div>
                  {ses.topic && (
                    <p className="text-xs text-slate-700 font-medium line-clamp-2">
                      {ses.topic}
                    </p>
                  )}
                  {ses.nextTopic && (
                    <p className="text-[11px] text-slate-500 truncate">
                      Lanjutan: {ses.nextTopic}
                    </p>
                  )}
                  <p className="text-xs text-slate-600 tabular-nums">
                    H {ses.presentCount} · S {ses.sickCount} · I {ses.permitCount} · A{' '}
                    {ses.absentCount}
                    {hasSyncedJournal ? ' · Jurnal Tersimpan' : ''}
                  </p>
                </button>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSessionId(ses.id);
                      setSavedNotice(null);
                    }}
                    className={`font-medium hover:underline ${subjectTheme.subTextAccent}`}
                  >
                    {active ? 'Sedang Dipilih' : 'Buka / Ubah'}
                  </button>

                  {isConfirming ? (
                    <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded px-2 py-0.5">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => void handleDeleteSession(ses.id)}
                        className="px-1.5 py-0.5 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded disabled:opacity-50"
                      >
                        {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSessionId(null)}
                        className="px-1 py-0.5 text-[11px] text-slate-600 hover:text-slate-900"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSessionId(ses.id)}
                      className="text-slate-400 hover:text-rose-600 font-medium"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
