import { useMemo } from 'react';
import {
  deleteAttendanceSession,
  deleteJournal,
  fetchAttendanceEntries,
  saveAttendanceSessionAndEntries,
  upsertLinkedJournal,
} from '../../lib/firestoreService';
import { formatIndonesianDate } from '../../lib/validation';
import { subjectUsesPaiElements } from '../../types/pai';
import type { AttendanceSession, AttendanceStatus, ClassRoom, Student, TeachingJournal } from '../../types/pai';

import { useSessionForm } from './useSessionForm';

interface UseSessionActionsParams {
  form: ReturnType<typeof useSessionForm>;
  uid: string;
  activeClass: ClassRoom | null;
  activeSubject: string;
  classStudents: Student[];
  classSessions: AttendanceSession[];
  journals: TeachingJournal[];
  onRefreshAll: () => Promise<void>;
}


export function useSessionActions({
  form,
  uid,
  activeClass,
  activeSubject,
  classStudents,
  classSessions,
  journals,
  onRefreshAll,
}: UseSessionActionsParams) {
const {
  activeSessionId,
  setActiveSessionId,
  date,
  meetingNumber,
  periodRange,
  elementPai,
  topic,
  nextTopic,
  learningObjective,
  activities,
  reflection,
  sessionNotes,
  statusMap,
  setStatusMap,
  noteMap,
  setNoteMap,
  existingEntryIds,
  copyingPrevious,
  setCopyingPrevious,
  setSaving,
  setDeletingSessionId,
  setSavedNotice,
  setConfirmDeleteSessionId,
  deletingSessionId,
} = form;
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

const handleMarkAllStatus = (status: AttendanceStatus) => {
  const next: Record<string, AttendanceStatus> = {};
  classStudents.forEach((s) => {
    next[s.id] = status;
  });
  setStatusMap(next);
};

const previousSession =
  activeSessionId === 'new' && classSessions.length > 0 ? classSessions[0] ?? null : null;

const handleCopyPreviousAttendance = async () => {
  if (!previousSession || copyingPrevious) return;
  setCopyingPrevious(true);
  setSavedNotice(null);
  try {
    const entries = await fetchAttendanceEntries(uid, previousSession.id);
    const nextStatus: Record<string, AttendanceStatus> = {};
    const nextNotes: Record<string, string> = {};
    classStudents.forEach((s) => {
      nextStatus[s.id] = 'H';
    });
    entries.forEach((e) => {
      nextStatus[e.studentId] = e.status;
      nextNotes[e.studentId] = e.note || '';
    });
    setStatusMap(nextStatus);
    setNoteMap(nextNotes);
    setSavedNotice({
      type: 'success',
      text: `Presensi disalin dari Pertemuan ke-${previousSession.meetingNumber} (${formatIndonesianDate(previousSession.date)}). Periksa kembali, lalu simpan.`,
    });
  } catch {
    setSavedNotice({
      type: 'error',
      text: 'Gagal menyalin presensi pertemuan sebelumnya. Silakan coba lagi.',
    });
  } finally {
    setCopyingPrevious(false);
  }
};

const handleSaveUnified = async (alsoSaveJournal: boolean) => {
  if (!activeClass || !activeClass.id || classStudents.length === 0) {
    setSavedNotice({
      type: 'error',
      text: 'Silakan pilih kelas yang sudah memiliki daftar siswa terlebih dahulu.',
    });
    return;
  }
  setSaving(true);
  setSavedNotice(null);
  try {
    const savedSessionId = await saveAttendanceSessionAndEntries(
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

    if (alsoSaveJournal) {
      const resolvedTopic = (
        topic.trim() ||
        (sessionNotes.trim()
          ? `Pertemuan ${meetingNumber}: ${sessionNotes.trim()}`
          : `Pertemuan ${meetingNumber} · ${activeSubject}`)
      ).slice(0, 160);
      const resolvedObjective = (
        learningObjective.trim() ||
        `Peserta didik memahami dan mempraktikkan materi "${resolvedTopic}".`
      ).slice(0, 500);
      const resolvedActivities = (
        activities.trim() ||
        `1. Pembukaan, doa, & presensi (Hadir: ${counts.H}, Sakit: ${counts.S}, Izin: ${counts.I}, Alpa: ${counts.A}).\n2. Penyampaian & diskusi materi "${resolvedTopic}".\n3. Latihan, penguatan, & doa penutup.`
      ).slice(0, 1000);
      const followUpText = nextTopic.trim()
        ? `Materi pertemuan berikutnya: ${nextTopic.trim()}`.slice(0, 400)
        : 'Penguatan materi dan persiapan pertemuan selanjutnya.';

      const linkedId = `jrn_${savedSessionId}`;
      const alreadyExists = journals.some((j) => j.id === linkedId);
      const usesEl = subjectUsesPaiElements(activeSubject);

      await upsertLinkedJournal(
        uid,
        linkedId,
        {
          classId: activeClass.id,
          className: activeClass.name,
          subject: activeSubject,
          date,
          periodRange: periodRange.trim() || `Pertemuan ke-${meetingNumber}`,
          elementPai: usesEl ? (elementPai === 'Umum' ? "Al-Qur'an dan Hadis" : elementPai) : 'Umum',
          topic: resolvedTopic,
          learningObjective: resolvedObjective,
          activities: resolvedActivities,
          reflection:
            sessionNotes.trim() ||
            reflection.trim() ||
            'Pembelajaran berjalan tertib dan kondusif.',
          followUp: followUpText,
          attendanceSummary: `H: ${counts.H} · S: ${counts.S} · I: ${counts.I} · A: ${counts.A}`,
        },
        alreadyExists
      );
    }

    await onRefreshAll();
    setActiveSessionId(savedSessionId);
    setSavedNotice({
      type: 'success',
      text: alsoSaveJournal
        ? `Absensi & Jurnal Mengajar ${activeSubject} Kelas ${activeClass.name} (${formatIndonesianDate(date)}) berhasil disimpan dan tersinkron otomatis.`
        : `Absensi ${activeSubject} Kelas ${activeClass.name} (${formatIndonesianDate(date)}) berhasil disimpan.`,
    });
  } catch (err) {
    setSavedNotice({
      type: 'error',
      text: `Gagal menyimpan: ${err instanceof Error ? err.message : 'Kendala akses database.'}`,
    });
  } finally {
    setSaving(false);
  }
};

const handleDeleteSession = async (sessionId: string) => {
  if (deletingSessionId) return;
  setDeletingSessionId(sessionId);
  try {
    await deleteAttendanceSession(uid, sessionId);
    const linkedId = `jrn_${sessionId}`;
    if (journals.some((j) => j.id === linkedId)) {
      await deleteJournal(linkedId).catch(() => undefined);
    }
    if (activeSessionId === sessionId) {
      setActiveSessionId('new');
    }
    setConfirmDeleteSessionId(null);
    await onRefreshAll();
  } finally {
    setDeletingSessionId(null);
  }
};

return {
  counts,
  handleMarkAllStatus,
  previousSession,
  handleCopyPreviousAttendance,
  handleSaveUnified,
  handleDeleteSession,
};
}
