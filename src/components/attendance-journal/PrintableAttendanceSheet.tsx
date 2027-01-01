import { formatIndonesianDate } from '../../lib/validation';
import { ATTENDANCE_LABELS } from '../../types/pai';
import type { AttendanceStatus, ClassRoom, Student } from '../../types/pai';

interface PrintableAttendanceSheetProps {
  activeClass: ClassRoom;
  activeSubject: string;
  date: string;
  meetingNumber: string;
  periodRange: string;
  topic: string;
  students: Student[];
  statusMap: Record<string, AttendanceStatus>;
  noteMap: Record<string, string>;
}

/**
 * Paper attendance sheet rendered only when printing (the on-screen
 * workspace is hidden via `print:hidden` in AttendanceJournalView).
 */
export function PrintableAttendanceSheet({
  activeClass,
  activeSubject,
  date,
  meetingNumber,
  periodRange,
  topic,
  students,
  statusMap,
  noteMap,
}: PrintableAttendanceSheetProps) {
  const counts = { H: 0, S: 0, I: 0, A: 0 };
  students.forEach((stu) => {
    const st = statusMap[stu.id] ?? 'H';
    counts[st] += 1;
  });

  return (
    <div className="text-black">
      <h1 className="text-center text-xl font-bold uppercase">Daftar Hadir Siswa</h1>

      <dl className="mt-4 grid grid-cols-[10rem_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="font-semibold">Kelas</dt>
        <dd>: {activeClass.name}</dd>
        <dt className="font-semibold">Mata Pelajaran</dt>
        <dd>: {activeSubject}</dd>
        <dt className="font-semibold">Pertemuan Ke-</dt>
        <dd>: {meetingNumber || '-'}</dd>
        <dt className="font-semibold">Tanggal</dt>
        <dd>: {formatIndonesianDate(date)}</dd>
        <dt className="font-semibold">Jam Pelajaran</dt>
        <dd>: {periodRange || '-'}</dd>
        <dt className="font-semibold">Materi</dt>
        <dd>: {topic || '-'}</dd>
      </dl>

      <table className="mt-4 w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="w-12 border border-slate-500 px-2 py-1.5 text-center">No</th>
            <th className="border border-slate-500 px-2 py-1.5 text-left">Nama Siswa</th>
            <th className="w-36 border border-slate-500 px-2 py-1.5 text-center">Status</th>
            <th className="border border-slate-500 px-2 py-1.5 text-left">Keterangan</th>
          </tr>
        </thead>
        <tbody>
          {students.map((stu, idx) => {
            const st = statusMap[stu.id] ?? 'H';
            return (
              <tr key={stu.id}>
                <td className="border border-slate-500 px-2 py-1.5 text-center">{idx + 1}</td>
                <td className="border border-slate-500 px-2 py-1.5">{stu.name}</td>
                <td className="border border-slate-500 px-2 py-1.5 text-center">
                  {ATTENDANCE_LABELS[st]}
                </td>
                <td className="border border-slate-500 px-2 py-1.5">{noteMap[stu.id] || ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-4 flex items-start justify-between gap-8 text-sm">
        <p className="tabular-nums">
          Hadir: {counts.H} · Sakit: {counts.S} · Izin: {counts.I} · Alpa: {counts.A}
        </p>
        <div className="w-56 text-center">
          <p>Guru Mata Pelajaran,</p>
          <div className="h-20" />
          <p>( ........................ )</p>
        </div>
      </div>
    </div>
  );
}
