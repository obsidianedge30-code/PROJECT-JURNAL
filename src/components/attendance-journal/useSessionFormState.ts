import { useState } from 'react';
import { getTodayIsoDate } from '../../lib/validation';
import { subjectUsesPaiElements } from '../../types/pai';
import type { AttendanceStatus, ElementPai } from '../../types/pai';

export interface UseSessionFormStateParams {
  activeSubject: string;
}

export function useSessionFormState({ activeSubject }: UseSessionFormStateParams) {
  const [activeSessionId, setActiveSessionId] = useState<string>('new');
  const [date, setDate] = useState(getTodayIsoDate());
  const [meetingNumber, setMeetingNumber] = useState('1');
  const [periodRange, setPeriodRange] = useState('Jam ke 1-3');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [selectedSubIdx, setSelectedSubIdx] = useState<number | null>(null);

  const [elementPai, setElementPai] = useState<ElementPai>(
    subjectUsesPaiElements(activeSubject) ? "Al-Qur'an dan Hadis" : 'Umum'
  );
  const [topic, setTopic] = useState('');
  const [nextTopic, setNextTopic] = useState('');
  const [learningObjective, setLearningObjective] = useState('');
  const [activities, setActivities] = useState('');
  const [reflection, setReflection] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');

  const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [existingEntryIds, setExistingEntryIds] = useState<Set<string>>(new Set());
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copyingPrevious, setCopyingPrevious] = useState(false);
  const [savedNotice, setSavedNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState<string | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

  return {
    activeSessionId,
    setActiveSessionId,
    date,
    setDate,
    meetingNumber,
    setMeetingNumber,
    periodRange,
    setPeriodRange,
    selectedChapterId,
    setSelectedChapterId,
    selectedSubIdx,
    setSelectedSubIdx,
    elementPai,
    setElementPai,
    topic,
    setTopic,
    nextTopic,
    setNextTopic,
    learningObjective,
    setLearningObjective,
    activities,
    setActivities,
    reflection,
    setReflection,
    sessionNotes,
    setSessionNotes,
    statusMap,
    setStatusMap,
    noteMap,
    setNoteMap,
    existingEntryIds,
    setExistingEntryIds,
    loadingEntries,
    setLoadingEntries,
    saving,
    setSaving,
    copyingPrevious,
    setCopyingPrevious,
    savedNotice,
    setSavedNotice,
    confirmDeleteSessionId,
    setConfirmDeleteSessionId,
    deletingSessionId,
    setDeletingSessionId,
  };
}
