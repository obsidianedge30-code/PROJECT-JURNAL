import { useMemo } from 'react';
import { deleteAttendanceSession, deleteJournal, fetchAttendanceEntries } from '../../lib/firestoreService';
import { formatIndonesianDate } from '../../lib/validation';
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


import { useSessionSaveUnified } from './useSessionSaveUnified';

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
  statusMap,
  setStatusMap,
  setNoteMap,
  copyingPrevious,
  setCopyingPrevious,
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

const { handleSaveUnified } = useSessionSaveUnified({
  form, uid, activeClass, activeSubject, classStudents, journals, counts, onRefreshAll,
});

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
