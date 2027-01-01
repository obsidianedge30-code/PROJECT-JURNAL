import type { Dispatch, SetStateAction } from 'react';
import { ATTENDANCE_LABELS } from '../../types/pai';
import type { AttendanceStatus, Student } from '../../types/pai';

interface AttendanceRollCallPanelProps {
  classStudents: Student[];
  loadingEntries: boolean;
  noteMap: Record<string, string>;
  setNoteMap: Dispatch<SetStateAction<Record<string, string>>>;
  setStatusMap: Dispatch<SetStateAction<Record<string, AttendanceStatus>>>;
  statusMap: Record<string, AttendanceStatus>;
}

export function AttendanceRollCallPanel({
  classStudents,
  loadingEntries,
  noteMap,
  setNoteMap,
  setStatusMap,
  statusMap,
}: AttendanceRollCallPanelProps) {
  return (
    <>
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
    </>
  );
}
