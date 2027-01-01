import { formatIndonesianDate } from '../../lib/validation';
import type { ClassAnalyticsItem } from './analyticsTypes';

interface ClassHistoryTableProps {
  activeSubject: string;
  selectedClassData: ClassAnalyticsItem;
}

export function ClassHistoryTable({
  activeSubject,
  selectedClassData,
}: ClassHistoryTableProps) {
  return (
<div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
  <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
      Kronologi Pertemuan &amp; Materi Kelas {selectedClassData.classRoom.name}
    </h4>
    <span className="text-xs text-slate-500">
      Total {selectedClassData.clsSessions.length} pertemuan tercatat
    </span>
  </div>

  {selectedClassData.clsSessions.length === 0 ? (
    <div className="p-8 text-center text-xs text-slate-500">
      Belum ada pertemuan yang dicatat untuk Kelas {selectedClassData.classRoom.name} pada mapel {activeSubject}.
    </div>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-100/50 text-slate-600 font-semibold">
            <th className="py-2.5 px-4 w-24">Pertemuan</th>
            <th className="py-2.5 px-4 w-32">Tanggal</th>
            <th className="py-2.5 px-4">Materi Pembelajaran</th>
            <th className="py-2.5 px-4">Materi Selanjutnya</th>
            <th className="py-2.5 px-4 text-center">Kehadiran (H/S/I/A)</th>
            <th className="py-2.5 px-4">Catatan</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {selectedClassData.clsSessions.map((ses) => (
            <tr key={ses.id} className="hover:bg-slate-50">
              <td className="py-2.5 px-4 font-bold text-slate-900">
                Ke-{ses.meetingNumber}
              </td>
              <td className="py-2.5 px-4 font-mono text-slate-600">
                {formatIndonesianDate(ses.date)}
              </td>
              <td className="py-2.5 px-4 font-medium text-slate-800">
                {ses.topic || '-'}
              </td>
              <td className="py-2.5 px-4 text-slate-600">
                {ses.nextTopic || '-'}
              </td>
              <td className="py-2.5 px-4 text-center font-mono tabular-nums text-slate-700">
                {ses.presentCount} / {ses.sickCount} / {ses.permitCount} / {ses.absentCount}
              </td>
              <td className="py-2.5 px-4 text-slate-500">
                {ses.notes || '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>
  );
}
