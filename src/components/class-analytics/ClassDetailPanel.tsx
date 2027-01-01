import type { Dispatch, SetStateAction } from 'react';
import { BookOpen, FileText, GraduationCap, Users } from 'lucide-react';
import { formatIndonesianDate } from '../../lib/validation';
import type { ClassAnalyticsItem } from './analyticsTypes';
import type { ClassRoom, WorkspaceTab } from '../../types/pai';

interface ClassDetailPanelProps {
  activeClassId: string;
  activeSubject: string;
  classes: ClassRoom[];
  kktp: number;
  onNavigateTab: (tab: WorkspaceTab, classId?: string, subject?: string) => void;
  onSelectClass: (classId: string) => void;
  selectedClassData: ClassAnalyticsItem;
  setActiveClassId: Dispatch<SetStateAction<string>>;
}

export function ClassDetailPanel({
  activeClassId,
  activeSubject,
  classes,
  kktp,
  onNavigateTab,
  onSelectClass,
  selectedClassData,
  setActiveClassId,
}: ClassDetailPanelProps) {
  return (
    <div className="space-y-6">
      {/* Class Selector Bar */}
      <div className="p-4 bg-white border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-600">Pilih Kelas yang Dianalisis:</span>
          <select
            value={activeClassId}
            onChange={(e) => {
              setActiveClassId(e.target.value);
              onSelectClass(e.target.value);
            }}
            className="px-3 py-1.5 text-sm font-bold border border-slate-300 rounded-lg bg-white text-slate-900"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name} (Tingkat {c.gradeLevel})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('nilai', activeClassId, activeSubject)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            <GraduationCap className="w-3.5 h-3.5 text-slate-600" />
            <span>Buka Nilai</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('jurnal', activeClassId, activeSubject)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Buka Absensi &amp; Jurnal</span>
          </button>
        </div>
      </div>

      {/* Rincian Status Kelas Terpilih */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Kartu 1: Status Progres Materi */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-700" />
              <h4 className="text-sm font-bold text-slate-900">Progres Pembelajaran</h4>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
              Pertemuan ke-{selectedClassData.meetingCount}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px] mb-0.5">Materi Terakhir yang Diajarkan:</span>
              <p className="font-semibold text-slate-900 text-sm leading-snug">
                {selectedClassData.latestTopic}
              </p>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px] mb-0.5">Rencana Materi Selanjutnya:</span>
              <p className="font-semibold text-emerald-800 text-sm leading-snug">
                {selectedClassData.nextPlannedTopic !== '-' ? selectedClassData.nextPlannedTopic : 'Belum dijadwalkan'}
              </p>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px] mb-0.5">Waktu Pertemuan Terakhir:</span>
              <p className="font-mono text-slate-700">
                {selectedClassData.lastDate !== '-' ? formatIndonesianDate(selectedClassData.lastDate) : '-'}
              </p>
            </div>
          </div>
        </div>

        {/* Kartu 2: Presensi & Siswa Butuh Perhatian */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-700" />
              <h4 className="text-sm font-bold text-slate-900">Rangkuman Presensi Siswa</h4>
            </div>
            <span className="text-xs font-mono font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded">
              {selectedClassData.attendancePct}% Hadir
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center text-xs py-1">
            <div className="p-2 bg-slate-50 rounded">
              <span className="text-[10px] text-slate-400 block">Hadir</span>
              <span className="font-bold text-emerald-700 text-sm">{selectedClassData.totalPresent}</span>
            </div>
            <div className="p-2 bg-slate-50 rounded">
              <span className="text-[10px] text-slate-400 block">Sakit</span>
              <span className="font-bold text-amber-700 text-sm">{selectedClassData.totalSick}</span>
            </div>
            <div className="p-2 bg-slate-50 rounded">
              <span className="text-[10px] text-slate-400 block">Izin</span>
              <span className="font-bold text-blue-700 text-sm">{selectedClassData.totalPermit}</span>
            </div>
            <div className="p-2 bg-slate-50 rounded">
              <span className="text-[10px] text-slate-400 block">Alpa</span>
              <span className="font-bold text-rose-700 text-sm">{selectedClassData.totalAbsent}</span>
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-800 block mb-1">
              Siswa Sering Tidak Masuk / Perlu Pantauan ({selectedClassData.studentAttendanceRisk.length}):
            </span>
            {selectedClassData.studentAttendanceRisk.length === 0 ? (
              <p className="text-xs text-slate-400 italic">
                Tidak ada siswa dengan alpa atau izin/sakit berlebih pada kelas ini.
              </p>
            ) : (
              <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 text-xs">
                {selectedClassData.studentAttendanceRisk.map((r) => (
                  <div key={r.student.id} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800 truncate">{r.student.name}</span>
                    <span className="font-mono text-[11px] tabular-nums shrink-0 text-slate-700">
                      {r.a > 0 && <strong className="text-rose-700 mr-1.5">{r.a}A</strong>}
                      {r.i > 0 && <span className="text-sky-700 mr-1.5">{r.i}I</span>}
                      {r.s > 0 && <span className="text-amber-700 mr-1.5">{r.s}S</span>}
                      <span className="text-slate-400">({r.pct}%)</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Kartu 3: Nilai & Siswa Butuh Remedial */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-amber-700" />
              <h4 className="text-sm font-bold text-slate-900">Ketuntasan KKTP ({kktp})</h4>
            </div>
            <span className="text-xs font-mono font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
              {selectedClassData.classAverageScore !== null ? `Rata: ${selectedClassData.classAverageScore}` : 'Belum Dinilai'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs bg-slate-50 p-2.5 rounded-lg">
            <div>
              <span className="text-slate-500 block text-[11px]">Siswa Tuntas KKTP:</span>
              <span className="font-bold text-emerald-800 text-sm">{selectedClassData.masteredStudents.length} siswa</span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 block text-[11px]">Siswa Butuh Remedial:</span>
              <span className="font-bold text-rose-800 text-sm">{selectedClassData.remedialStudents.length} siswa</span>
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-800 block mb-1">
              Daftar Siswa Perlu Remedial (&lt; {kktp}):
            </span>
            {selectedClassData.remedialStudents.length === 0 ? (
              <p className="text-xs text-slate-400 italic">
                {selectedClassData.studentsWithGrades > 0
                  ? 'Semua siswa yang dinilai telah mencapai batas KKTP.'
                  : 'Belum ada data nilai asesmen yang dimasukkan.'}
              </p>
            ) : (
              <div className="max-h-28 overflow-y-auto divide-y divide-slate-100 text-xs">
                {selectedClassData.remedialStudents.map((rem, i) => (
                  <div key={i} className="py-1 flex items-center justify-between">
                    <span className="font-medium text-slate-800 truncate">{rem.student.name}</span>
                    <span className="font-mono font-bold text-[11px] text-rose-700">
                      {rem.avg}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabel Riwayat Pertemuan Kelas Terpilih */}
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
    </div>
  );
}
