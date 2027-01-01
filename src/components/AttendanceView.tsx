import { useEffect, useMemo, useState } from 'react';
import { Check, ClipboardCheck, Download, FileText, Plus, Save } from 'lucide-react';
import { downloadCsv } from '../lib/csvExport';
import {
  deleteAttendanceSession,
  fetchAllAttendanceEntriesForClass,
  fetchAttendanceEntries,
  saveAttendanceSessionAndEntries,
  saveJournal,
} from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import { formatIndonesianDate, getTodayIsoDate } from '../lib/validation';
import {
  ATTENDANCE_LABELS,
  subjectUsesPaiElements,
  type AttendanceEntry,
  type AttendanceSession,
  type AttendanceStatus,
  type ClassRoom,
  type CurriculumItem,
  type Student,
  type WorkspaceTab,
} from '../types/pai';

interface AttendanceViewProps {
  uid: string;
  subjects: string[];
  classes: ClassRoom[];
  students: Student[];
  sessions: AttendanceSession[];
  curriculumItems?: CurriculumItem[];
  selectedClassId: string;
  selectedSubject: string;
  onSelectClass: (classId: string) => void;
  onSelectSubject: (subject: string) => void;
  onRefreshAll: () => Promise<void>;
  onNavigateWithJournalPreset: (
    tab: WorkspaceTab,
    classId: string,
    summaryText: string,
    date: string,
    subject?: string,
    topic?: string,
    followUp?: string
  ) => void;
}

export function AttendanceView({
  uid,
  subjects,
  classes,
  students,
  sessions,
  curriculumItems = [],
  selectedClassId,
  selectedSubject,
  onSelectClass,
  onSelectSubject,
  onRefreshAll,
  onNavigateWithJournalPreset,
}: AttendanceViewProps) {
  const activeSubject = subjects.includes(selectedSubject) ? selectedSubject : subjects[0];
  const subjectTheme = getSubjectTheme(activeSubject, subjects);

  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || classes[0] || null,
    [classes, selectedClassId]
  );

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === activeClass?.id)
        .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name)),
    [students, activeClass]
  );

  const classSessions = useMemo(
    () =>
      sessions.filter(
        (s) => s.classId === activeClass?.id && (s.subject || subjects[0]) === activeSubject
      ),
    [sessions, activeClass, activeSubject, subjects]
  );

  const [mode, setMode] = useState<'sesi' | 'rekap'>('sesi');
  const [activeSessionId, setActiveSessionId] = useState<string>('new');
  const [date, setDate] = useState(getTodayIsoDate());
  const [meetingNumber, setMeetingNumber] = useState('1');
  const [sessionNotes, setSessionNotes] = useState('');
  const [topic, setTopic] = useState('');
  const [nextTopic, setNextTopic] = useState('');
  const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [existingEntryIds, setExistingEntryIds] = useState<Set<string>>(new Set());
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [rekapEntries, setRekapEntries] = useState<AttendanceEntry[]>([]);
  const [loadingRekap, setLoadingRekap] = useState(false);
  const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState<string | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

  const curriculumSuggestions = useMemo(() => {
    return curriculumItems
      .filter((c) => (c.subject || subjects[0]) === activeSubject)
      .map((c) => c.topicTitle)
      .filter(Boolean);
  }, [curriculumItems, activeSubject, subjects]);

  const handleDeleteSession = async (sessionId: string) => {
    if (deletingSessionId) return;
    setDeletingSessionId(sessionId);
    try {
      await deleteAttendanceSession(uid, sessionId);
      if (activeSessionId === sessionId) {
        setActiveSessionId('new');
      }
      setConfirmDeleteSessionId(null);
      await onRefreshAll();
    } finally {
      setDeletingSessionId(null);
    }
  };

  // Reset form defaults when switching class, subject, or starting new session
  const activeClassId = activeClass?.id;
  const hasClassSessions = classSessions.length > 0;
  const maxMeetingNumber = classSessions.reduce((max, s) => Math.max(max, s.meetingNumber), 0);

  useEffect(() => {
    if (!activeClassId) return;
    if (hasClassSessions && activeSessionId === 'new') {
      setMeetingNumber(String(maxMeetingNumber + 1));
    } else if (!hasClassSessions) {
      setMeetingNumber('1');
    }
  }, [activeClassId, activeSubject, hasClassSessions, maxMeetingNumber, activeSessionId]);

  useEffect(() => {
    if (!activeClass) return;
    if (activeSessionId === 'new') {
      const initStatus: Record<string, AttendanceStatus> = {};
      classStudents.forEach((s) => {
        initStatus[s.id] = 'H';
      });
      setStatusMap(initStatus);
      setNoteMap({});
      setExistingEntryIds(new Set());
      setSessionNotes('');
      setTopic('');
      setNextTopic('');
      setDate(getTodayIsoDate());
      return;
    }

    const found = classSessions.find((s) => s.id === activeSessionId);
    if (!found) {
      setActiveSessionId('new');
      return;
    }

    setDate(found.date);
    setMeetingNumber(String(found.meetingNumber));
    setSessionNotes(found.notes || '');
    setTopic(found.topic || '');
    setNextTopic(found.nextTopic || '');

    let cancelled = false;
    setLoadingEntries(true);
    fetchAttendanceEntries(uid, found.id)
      .then((entries) => {
        if (cancelled) return;
        const nextStatus: Record<string, AttendanceStatus> = {};
        const nextNotes: Record<string, string> = {};
        const ids = new Set<string>();
        classStudents.forEach((s) => {
          nextStatus[s.id] = 'H';
        });
        entries.forEach((e) => {
          nextStatus[e.studentId] = e.status;
          nextNotes[e.studentId] = e.note || '';
          ids.add(e.id);
        });
        setStatusMap(nextStatus);
        setNoteMap(nextNotes);
        setExistingEntryIds(ids);
      })
      .finally(() => {
        if (!cancelled) setLoadingEntries(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally keyed on primitive ids/lengths; full objects would refetch entries and reset the form on every data refresh
  }, [activeSessionId, activeClass?.id, activeSubject, uid, classStudents.length]);

  useEffect(() => {
    if (mode !== 'rekap' || !activeClass) return;
    let cancelled = false;
    setLoadingRekap(true);
    fetchAllAttendanceEntriesForClass(uid, activeClass.id)
      .then((entries) => {
        if (!cancelled) setRekapEntries(entries);
      })
      .finally(() => {
        if (!cancelled) setLoadingRekap(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, activeClass, activeSubject, uid, sessions.length]);

  const counts = useMemo(() => {
    let H = 0;
    let S = 0;
    let I = 0;
    let A = 0;
    classStudents.forEach((s) => {
      const st = statusMap[s.id] || 'H';
      if (st === 'H') H += 1;
      else if (st === 'S') S += 1;
      else if (st === 'I') I += 1;
      else A += 1;
    });
    return { H, S, I, A };
  }, [classStudents, statusMap]);

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    classStudents.forEach((s) => {
      next[s.id] = 'H';
    });
    setStatusMap(next);
  };

  const handleSave = async () => {
    if (!activeClass || !activeClass.id || classStudents.length === 0) {
      setSavedNotice('⚠️ Silakan pilih kelas terlebih dahulu sebelum menyimpan.');
      return;
    }
    setSaving(true);
    setSavedNotice(null);
    try {
      const savedId = await saveAttendanceSessionAndEntries(
        uid,
        {
          classId: activeClass.id,
          className: activeClass.name,
          subject: activeSubject,
          date,
          meetingNumber: Number(meetingNumber) || 1,
          presentCount: counts.H,
          sickCount: counts.S,
          permitCount: counts.I,
          absentCount: counts.A,
          notes: sessionNotes.trim(),
          topic: topic.trim(),
          nextTopic: nextTopic.trim(),
        },
        classStudents.map((s) => ({
          studentId: s.id,
          studentName: s.name,
          status: statusMap[s.id] || 'H',
          note: noteMap[s.id] || '',
        })),
        activeSessionId === 'new' ? undefined : activeSessionId,
        existingEntryIds
      );
      await onRefreshAll();
      setActiveSessionId(savedId);
      setSavedNotice(
        `Absensi ${activeSubject} Kelas ${activeClass.name} tanggal ${formatIndonesianDate(date)} berhasil disimpan.`
      );
    } catch (err) {
      setSavedNotice(
        `Gagal menyimpan absensi: ${err instanceof Error ? err.message : 'Kendala izin akses'}`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndJournal = async () => {
    if (!activeClass || !activeClass.id || classStudents.length === 0) {
      setSavedNotice('⚠️ Silakan pilih kelas terlebih dahulu sebelum menyimpan.');
      return;
    }
    setSaving(true);
    setSavedNotice(null);
    try {
      const savedId = await saveAttendanceSessionAndEntries(
        uid,
        {
          classId: activeClass.id,
          className: activeClass.name,
          subject: activeSubject,
          date,
          meetingNumber: Number(meetingNumber) || 1,
          presentCount: counts.H,
          sickCount: counts.S,
          permitCount: counts.I,
          absentCount: counts.A,
          notes: sessionNotes.trim(),
          topic: topic.trim(),
          nextTopic: nextTopic.trim(),
        },
        classStudents.map((s) => ({
          studentId: s.id,
          studentName: s.name,
          status: statusMap[s.id] || 'H',
          note: noteMap[s.id] || '',
        })),
        activeSessionId === 'new' ? undefined : activeSessionId,
        existingEntryIds
      );

      const resolvedTopic =
        topic.trim() ||
        (sessionNotes ? `Pertemuan ${meetingNumber}: ${sessionNotes}` : `Pertemuan ${meetingNumber} · ${activeSubject}`);

      await saveJournal(uid, {
        classId: activeClass.id,
        className: activeClass.name,
        subject: activeSubject,
        date,
        periodRange: `Pertemuan ke-${meetingNumber}`,
        elementPai: subjectUsesPaiElements(activeSubject) ? "Al-Qur'an dan Hadis" : 'Umum',
        topic: resolvedTopic,
        learningObjective: `Melaksanakan kegiatan pembelajaran materi "${resolvedTopic}" dan pemeriksaan kehadiran peserta didik.`,
        activities: `1. Memeriksa kehadiran peserta didik (Hadir: ${counts.H}, Sakit: ${counts.S}, Izin: ${counts.I}, Alpa: ${counts.A}).\n2. Pembahasan materi: ${resolvedTopic}.\n3. Diskusi, latihan dan tanya jawab peserta didik.\n4. Refleksi dan persiapan materi berikutnya.`,
        reflection: 'Peserta didik berpartisipasi aktif dalam kegiatan pembelajaran.',
        followUp: nextTopic.trim()
          ? `Materi pertemuan selanjutnya: ${nextTopic.trim()}`
          : 'Pemberian penguatan materi dan tugas mandiri terstruktur.',
        attendanceSummary: `Hadir: ${counts.H}, Sakit: ${counts.S}, Izin: ${counts.I}, Alpa: ${counts.A}`,
      });

      await onRefreshAll();
      setActiveSessionId(savedId);
      setSavedNotice(
        `Absensi & Jurnal Mengajar ${activeSubject} Kelas ${activeClass.name} berhasil disimpan & disinkronkan.`
      );
    } catch (err) {
      setSavedNotice(
        `Gagal menyimpan: ${err instanceof Error ? err.message : 'Kendala izin akses'}`
      );
    } finally {
      setSaving(false);
    }
  };

  const rekapRows = useMemo(() => {
    const validSessionIds = new Set(classSessions.map((s) => s.id));
    const subjectEntries = rekapEntries.filter((e) => validSessionIds.has(e.sessionId));
    return classStudents.map((stu, idx) => {
      const stuEntries = subjectEntries.filter((e) => e.studentId === stu.id);
      const h = stuEntries.filter((e) => e.status === 'H').length;
      const s = stuEntries.filter((e) => e.status === 'S').length;
      const i = stuEntries.filter((e) => e.status === 'I').length;
      const a = stuEntries.filter((e) => e.status === 'A').length;
      const total = stuEntries.length;
      const pct = total > 0 ? Math.round((h / total) * 100) : 0;
      return { idx: idx + 1, student: stu, h, s, i, a, total, pct };
    });
  }, [classStudents, rekapEntries, classSessions]);

  const handleExportRekapCsv = () => {
    if (!activeClass) return;
    const safeSubject = activeSubject.replace(/[^a-zA-Z0-9]+/g, '_');
    downloadCsv(
      `Rekap_Absensi_${safeSubject}_${activeClass.name}.csv`,
      ['No', 'NIS', 'Nama Siswa', 'L/P', 'Mata Pelajaran', 'Hadir', 'Sakit', 'Izin', 'Alpa', 'Total Pertemuan', 'Persentase Hadir (%)'],
      rekapRows.map((r) => [
        r.idx,
        r.student.nis || '-',
        r.student.name,
        r.student.gender,
        activeSubject,
        r.h,
        r.s,
        r.i,
        r.a,
        r.total,
        r.pct,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Absensi Siswa per Kelas &amp; Mapel</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Langkah 3: Catat kehadiran siswa tiap pertemuan per mata pelajaran dan pantau rekap semester.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {classes.length > 0 && (
            <select
              value={activeClass?.id || ''}
              onChange={(e) => {
                onSelectClass(e.target.value);
                setActiveSessionId('new');
                setSavedNotice(null);
              }}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 font-medium"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Kelas {c.name}
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('sesi')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'sesi'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Catat Pertemuan
            </button>
            <button
              type="button"
              onClick={() => setMode('rekap')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'rekap'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Rekap per Siswa
            </button>
          </div>
        </div>
      </div>

      {/* Contrasting Subject Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {subjects.map((subj) => {
          const theme = getSubjectTheme(subj, subjects);
          const active = subj === activeSubject;
          return (
            <button
              key={subj}
              type="button"
              onClick={() => {
                onSelectSubject(subj);
                setActiveSessionId('new');
                setSavedNotice(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                active ? theme.activeSegment : theme.inactiveSegment
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
                aria-hidden="true"
              />
              <span>{subj}</span>
            </button>
          );
        })}
      </div>

      {!activeClass || classStudents.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <ClipboardCheck className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-slate-700">
            {!activeClass
              ? 'Belum ada kelas terdaftar.'
              : `Kelas ${activeClass.name} belum memiliki daftar siswa.`}
          </p>
          <p className="text-xs text-slate-500">
            Silakan tambahkan kelas dan nama siswa di menu Kelas &amp; Siswa terlebih dahulu.
          </p>
        </div>
      ) : mode === 'rekap' ? (
        <div className={`bg-white border rounded-xl overflow-hidden ${subjectTheme.borderTint}`}>
          <div className={`p-5 border-b flex flex-wrap items-center justify-between gap-4 ${subjectTheme.surfaceTint} ${subjectTheme.headerBorderTint}`}>
            <div>
              <h3 className={`text-base font-semibold ${subjectTheme.textAccent}`}>
                Rekap Kehadiran Kelas {activeClass.name} · {activeSubject}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                Berdasarkan {classSessions.length} pertemuan tercatat
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportRekapCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh CSV Rekap</span>
            </button>
          </div>

          {loadingRekap ? (
            <div className="p-8 text-center text-sm text-slate-500">Memuat rekap absensi...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4 w-12 text-right">No</th>
                    <th className="py-3 px-4">Nama Siswa</th>
                    <th className="py-3 px-4 text-right tabular-nums">Hadir</th>
                    <th className="py-3 px-4 text-right tabular-nums">Sakit</th>
                    <th className="py-3 px-4 text-right tabular-nums">Izin</th>
                    <th className="py-3 px-4 text-right tabular-nums">Alpa</th>
                    <th className="py-3 px-4 text-right tabular-nums">Kehadiran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {rekapRows.map((row) => (
                    <tr key={row.student.id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                        {row.idx}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {row.student.name}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                        {row.h}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-700">
                        {row.s}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-sky-700">
                        {row.i}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-rose-700">
                        {row.a}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {row.total > 0 ? `${row.pct}%` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Session History Sidebar */}
          <aside className={`lg:col-span-4 bg-white border rounded-xl overflow-hidden ${subjectTheme.borderTint}`}>
            <div className={`p-4 border-b flex items-center justify-between gap-2 ${subjectTheme.surfaceTint} ${subjectTheme.headerBorderTint}`}>
              <h3 className={`text-xs font-semibold ${subjectTheme.textAccent}`}>
                Riwayat Pertemuan ({classSessions.length})
              </h3>
              <button
                type="button"
                onClick={() => {
                  setActiveSessionId('new');
                  setSavedNotice(null);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${subjectTheme.solidButton}`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Pertemuan Baru</span>
              </button>
            </div>
            <div className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto">
              {classSessions.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Belum ada riwayat absensi {activeSubject} untuk Kelas {activeClass.name}. Isi formulir di sebelah kanan lalu simpan.
                </div>
              ) : (
                classSessions.map((ses) => {
                  const active = ses.id === activeSessionId;
                  const isConfirming = confirmDeleteSessionId === ses.id;
                  const isDeleting = deletingSessionId === ses.id;
                  return (
                    <div
                      key={ses.id}
                      className={`p-4 transition-colors border-b border-slate-100 last:border-b-0 space-y-2 ${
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
                          <span className={`text-sm font-semibold ${active ? subjectTheme.textAccent : 'text-slate-900'}`}>
                            Pertemuan ke-{ses.meetingNumber} {active && '(Sedang Diedit)'}
                          </span>
                          <span className="font-mono text-xs text-slate-500 tabular-nums">
                            {formatIndonesianDate(ses.date)}
                          </span>
                        </div>
                        {ses.topic && (
                          <p className="text-xs text-slate-700 font-medium truncate">
                            <span className="text-slate-400 font-normal">Materi: </span>{ses.topic}
                          </p>
                        )}
                        {ses.nextTopic && (
                          <p className="text-[11px] text-slate-500 truncate">
                            <span className="text-slate-400 font-normal">Selanjutnya: </span>{ses.nextTopic}
                          </p>
                        )}
                        <p className="text-xs text-slate-600 tabular-nums">
                          Hadir {ses.presentCount} · Sakit {ses.sickCount} · Izin {ses.permitCount} · Alpa {ses.absentCount}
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
                          {active ? 'Sedang Dipilih' : 'Ubah Absensi'}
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

          {/* Attendance Roll Call Sheet */}
          <section className={`lg:col-span-8 bg-white border rounded-xl overflow-hidden ${subjectTheme.borderTint}`}>
            <div className={`p-5 border-b space-y-4 ${subjectTheme.surfaceTint} ${subjectTheme.headerBorderTint}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className={`text-base font-semibold ${subjectTheme.textAccent}`}>
                    {activeSessionId === 'new'
                      ? `Catat Absensi Baru · Kelas ${activeClass.name}`
                      : `Ubah Absensi Pertemuan ke-${meetingNumber} · Kelas ${activeClass.name}`}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                    <span className={`inline-flex items-center gap-1.5 font-semibold ${subjectTheme.subTextAccent}`}>
                      <span className={`w-2 h-2 rounded-xs shrink-0 ${subjectTheme.swatchBg}`} aria-hidden="true" />
                      <span>{activeSubject}</span>
                    </span>{' '}
                    · Hadir: {counts.H} · Sakit: {counts.S} · Izin: {counts.I} · Alpa: {counts.A}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleMarkAllPresent}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Tandai Hadir Semua</span>
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg"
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
                    className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Catatan Pertemuan (Opsional)
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={sessionNotes}
                    onChange={(e) => setSessionNotes(e.target.value)}
                    placeholder="Mis. Praktik di musala / lab"
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {/* Kolom Materi & Materi Selanjutnya */}
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-800">
                      Materi Pembelajaran (Pertemuan Ini)
                    </label>
                    {curriculumSuggestions.length > 0 && (
                      <span className="text-[11px] text-slate-400">Pilih / ketik bebas</span>
                    )}
                  </div>
                  <input
                    type="text"
                    list="materi-suggestions"
                    maxLength={200}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Mis. Bab 3: Menghadirkan Salat dan Zikir dalam Kehidupan"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-600 bg-white"
                  />
                  <datalist id="materi-suggestions">
                    {curriculumSuggestions.map((item, idx) => (
                      <option key={idx} value={item} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-800">
                      Materi Pertemuan Selanjutnya
                    </label>
                    <span className="text-[11px] text-slate-400">Rencana pertemuan depan</span>
                  </div>
                  <input
                    type="text"
                    maxLength={200}
                    value={nextTopic}
                    onChange={(e) => setNextTopic(e.target.value)}
                    placeholder="Mis. Praktik Penyelenggaraan Salat Jenazah & Refleksi"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-600 bg-white"
                  />
                </div>
              </div>

              {savedNotice && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-emerald-800">{savedNotice}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateWithJournalPreset(
                        'jurnal',
                        activeClass.id,
                        `H: ${counts.H} · S: ${counts.S} · I: ${counts.I} · A: ${counts.A}`,
                        date,
                        activeSubject,
                        topic.trim(),
                        nextTopic.trim() ? `Materi pertemuan selanjutnya: ${nextTopic.trim()}` : undefined
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Lanjut Isi Jurnal Mengajar</span>
                  </button>
                </div>
              )}
            </div>

            {loadingEntries ? (
              <div className="p-8 text-center text-sm text-slate-500">Memuat daftar kehadiran...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-4 w-12 text-right">No</th>
                      <th className="py-3 px-4">Nama Siswa</th>
                      <th className="py-3 px-4">Status Kehadiran</th>
                      <th className="py-3 px-4 w-44">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {classStudents.map((stu, idx) => {
                      const currentStatus = statusMap[stu.id] || 'H';
                      return (
                        <tr key={stu.id} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">{stu.name}</td>
                          <td className="py-2.5 px-4">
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
                          <td className="py-2.5 px-4">
                            <input
                              type="text"
                              maxLength={200}
                              value={noteMap[stu.id] || ''}
                              onChange={(e) =>
                                setNoteMap((prev) => ({ ...prev, [stu.id]: e.target.value }))
                              }
                              placeholder="Catatan..."
                              className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-600"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() =>
                  onNavigateWithJournalPreset(
                    'jurnal',
                    activeClass.id,
                    `H: ${counts.H} · S: ${counts.S} · I: ${counts.I} · A: ${counts.A}${sessionNotes ? ` | ${sessionNotes}` : ''}`,
                    date,
                    activeSubject,
                    topic.trim(),
                    nextTopic.trim() ? `Materi pertemuan selanjutnya: ${nextTopic.trim()}` : undefined
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4 text-slate-600" />
                <span>Buka Jurnal Mengajar</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveAndJournal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shadow-xs disabled:opacity-50"
              >
                <FileText className="w-4 h-4" />
                <span>{saving ? 'Menyinkronkan...' : 'Simpan Absensi & Jurnal Otomatis'}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap ${subjectTheme.solidButton}`}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Absensi Saja'}</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
