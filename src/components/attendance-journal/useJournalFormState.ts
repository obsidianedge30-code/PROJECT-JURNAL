import { useState } from 'react';
import { getTodayIsoDate } from '../../lib/validation';
import type { ClassRoom, ElementPai, TeachingJournal } from '../../types/pai';

export interface UseJournalFormStateParams {
  activeClass: ClassRoom | null;
  activeSubject: string;
}

export function useJournalFormState(params: UseJournalFormStateParams) {
  const { activeClass, activeSubject } = params;
  const [filterJournalSubject, setFilterJournalSubject] = useState<string>('all');
  const [filterJournalClassId, setFilterJournalClassId] = useState<string>('all');
  const [filterJournalElement, setFilterJournalElement] = useState<string>('all');
  const [showJournalModal, setShowJournalModal] = useState(false);
  const [editingJournal, setEditingJournal] = useState<TeachingJournal | null>(null);
  const [jClassId, setJClassId] = useState(activeClass?.id || '');
  const [jSubject, setJSubject] = useState(activeSubject);
  const [jDate, setJDate] = useState(getTodayIsoDate());
  const [jPeriodRange, setJPeriodRange] = useState('Jam ke 1-3');
  const [jElementPai, setJElementPai] = useState<ElementPai>("Al-Qur'an dan Hadis");
  const [jTopic, setJTopic] = useState('');
  const [jObjective, setJObjective] = useState('');
  const [jActivities, setJActivities] = useState('');
  const [jReflection, setJReflection] = useState('');
  const [jFollowUp, setJFollowUp] = useState('');
  const [jAttendanceSummary, setJAttendanceSummary] = useState('');
  const [jChapterId, setJChapterId] = useState('');
  const [jSubIdx, setJSubIdx] = useState<number | null>(null);
  const [jSaving, setJSaving] = useState(false);
  const [jDeletingId, setJDeletingId] = useState<string | null>(null);

  return {
    filterJournalSubject,
    setFilterJournalSubject,
    filterJournalClassId,
    setFilterJournalClassId,
    filterJournalElement,
    setFilterJournalElement,
    showJournalModal,
    setShowJournalModal,
    editingJournal,
    setEditingJournal,
    jClassId,
    setJClassId,
    jSubject,
    setJSubject,
    jDate,
    setJDate,
    jPeriodRange,
    setJPeriodRange,
    jElementPai,
    setJElementPai,
    jTopic,
    setJTopic,
    jObjective,
    setJObjective,
    jActivities,
    setJActivities,
    jReflection,
    setJReflection,
    jFollowUp,
    setJFollowUp,
    jAttendanceSummary,
    setJAttendanceSummary,
    jChapterId,
    setJChapterId,
    jSubIdx,
    setJSubIdx,
    jSaving,
    setJSaving,
    jDeletingId,
    setJDeletingId,
  };
}
