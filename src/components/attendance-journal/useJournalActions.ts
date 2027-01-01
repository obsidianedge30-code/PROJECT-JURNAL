import type * as React from 'react';
import { downloadCsv } from '../../lib/csvExport';
import { deleteJournal, saveJournal } from '../../lib/firestoreService';
import { getTodayIsoDate } from '../../lib/validation';
import { subjectUsesPaiElements } from '../../types/pai';
import type { ClassRoom, TeachingJournal } from '../../types/pai';
import type { useJournalFormState } from './useJournalFormState';

export interface UseJournalActionsParams {
  form: ReturnType<typeof useJournalFormState>;
  uid: string;
  subjects: string[];
  classes: ClassRoom[];
  activeClass: ClassRoom | null;
  activeSubject: string;
  filteredJournals: TeachingJournal[];
  onRefreshAll: () => Promise<void>;
}

export function useJournalActions(params: UseJournalActionsParams) {
  const { form, uid, subjects, classes, activeClass, activeSubject, filteredJournals, onRefreshAll } = params;
  const {
    filterJournalSubject,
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
    setJChapterId,
    setJSubIdx,
    jSaving,
    setJSaving,
    jDeletingId,
    setJDeletingId,
  } = form;

  const openNewJournalModal = () => {
    setEditingJournal(null);
    setJClassId(activeClass?.id || classes[0]?.id || '');
    const initSubj = filterJournalSubject !== 'all' ? filterJournalSubject : activeSubject;
    setJSubject(initSubj);
    setJDate(getTodayIsoDate());
    setJPeriodRange('Jam ke 1-3');
    setJElementPai(subjectUsesPaiElements(initSubj) ? "Al-Qur'an dan Hadis" : 'Umum');
    setJChapterId('');
    setJSubIdx(null);
    setJTopic('');
    setJObjective('');
    setJActivities('');
    setJReflection('');
    setJFollowUp('');
    setJAttendanceSummary('');
    setShowJournalModal(true);
  };

  const openEditJournalModal = (item: TeachingJournal) => {
    setEditingJournal(item);
    setJClassId(item.classId);
    setJSubject(item.subject || subjects[0]);
    setJDate(item.date);
    setJPeriodRange(item.periodRange);
    setJElementPai(item.elementPai);
    setJChapterId('');
    setJSubIdx(null);
    setJTopic(item.topic);
    setJObjective(item.learningObjective);
    setJActivities(item.activities);
    setJReflection(item.reflection || '');
    setJFollowUp(item.followUp || '');
    setJAttendanceSummary(item.attendanceSummary || '');
    setShowJournalModal(true);
  };

  const handleSaveJournalModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const cls = classes.find((c) => c.id === jClassId);
    if (!cls || !jTopic.trim() || !jObjective.trim() || !jActivities.trim() || jSaving) return;
    setJSaving(true);
    try {
      const usesEl = subjectUsesPaiElements(jSubject || subjects[0]);
      await saveJournal(
        uid,
        {
          classId: cls.id,
          className: cls.name,
          subject: jSubject || subjects[0],
          date: jDate,
          periodRange: jPeriodRange.trim() || 'Jam ke 1-3',
          elementPai: usesEl ? (jElementPai === 'Umum' ? "Al-Qur'an dan Hadis" : jElementPai) : 'Umum',
          topic: jTopic.trim(),
          learningObjective: jObjective.trim(),
          activities: jActivities.trim(),
          reflection: jReflection.trim(),
          followUp: jFollowUp.trim(),
          attendanceSummary: jAttendanceSummary.trim(),
        },
        editingJournal?.id
      );
      await onRefreshAll();
      setShowJournalModal(false);
    } finally {
      setJSaving(false);
    }
  };

  const handleDeleteJournalRow = async (id: string) => {
    if (jDeletingId) return;
    setJDeletingId(id);
    try {
      await deleteJournal(id);
      await onRefreshAll();
    } finally {
      setJDeletingId(null);
    }
  };

  const handleExportJournalCsv = () => {
    downloadCsv(
      'Jurnal_Mengajar_SMP.csv',
      [
        'Tanggal',
        'Mata Pelajaran',
        'Kelas',
        'Jam Pelajaran',
        'Elemen / Fokus Materi',
        'Materi Pokok',
        'Tujuan Pembelajaran',
        'Kegiatan Pembelajaran',
        'Ringkasan Absensi',
        'Refleksi',
        'Tindak Lanjut',
      ],
      filteredJournals.map((j) => {
        const jSubj = j.subject || subjects[0];
        const showEl = subjectUsesPaiElements(jSubj) && j.elementPai !== 'Umum';
        return [
          j.date,
          jSubj,
          j.className,
          j.periodRange,
          showEl ? j.elementPai : '-',
          j.topic,
          j.learningObjective,
          j.activities,
          j.attendanceSummary || '-',
          j.reflection || '-',
          j.followUp || '-',
        ];
      })
    );
  };

  return {
    handleDeleteJournalRow,
    handleExportJournalCsv,
    handleSaveJournalModal,
    openEditJournalModal,
    openNewJournalModal,
  };
}
