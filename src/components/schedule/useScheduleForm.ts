import { useState } from 'react';
import type { FormEvent } from 'react';
import { deleteSchedule, saveSchedule } from '../../lib/firestoreService';
import type { ClassRoom, DayOfWeek, TeachingSchedule } from '../../types/pai';

interface UseScheduleFormParams {
  classes: ClassRoom[];
  filterSubject: string;
  onRefreshAll: () => Promise<void>;
  subjects: string[];
  uid: string;
}

export function useScheduleForm({
  classes,
  filterSubject,
  onRefreshAll,
  subjects,
  uid,
}: UseScheduleFormParams) {

const [showForm, setShowForm] = useState(false);
const [editing, setEditing] = useState<TeachingSchedule | null>(null);

const [classId, setClassId] = useState(classes[0]?.id || '');
const [subject, setSubject] = useState(subjects[0] || '');
const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>('Senin');
const [periodStart, setPeriodStart] = useState('1');
const [periodEnd, setPeriodEnd] = useState('3');
const [timeStart, setTimeStart] = useState('07:30');
const [timeEnd, setTimeEnd] = useState('09:30');
const [room, setRoom] = useState('');
const [topicNote, setTopicNote] = useState('');
const [saving, setSaving] = useState(false);
const [deletingId, setDeletingId] = useState<string | null>(null);

const openNewForm = (presetDay?: DayOfWeek) => {
  setEditing(null);
  setClassId(classes[0]?.id || '');
  setSubject(filterSubject !== 'all' ? filterSubject : subjects[0] || '');
  setDayOfWeek(presetDay || 'Senin');
  setPeriodStart('1');
  setPeriodEnd('3');
  setTimeStart('07:30');
  setTimeEnd('09:30');
  setRoom('');
  setTopicNote('');
  setShowForm(true);
};

const openEditForm = (item: TeachingSchedule) => {
  setEditing(item);
  setClassId(item.classId);
  setSubject(item.subject || subjects[0] || '');
  setDayOfWeek(item.dayOfWeek);
  setPeriodStart(String(item.periodStart));
  setPeriodEnd(String(item.periodEnd));
  setTimeStart(item.timeStart);
  setTimeEnd(item.timeEnd);
  setRoom(item.room || '');
  setTopicNote(item.topicNote || '');
  setShowForm(true);
};

const handleSave = async (e: FormEvent) => {
  e.preventDefault();
  const cls = classes.find((c) => c.id === classId);
  if (!cls) return;
  setSaving(true);
  try {
    const pStart = Number(periodStart) || 1;
    const pEnd = Math.max(pStart, Number(periodEnd) || pStart);
    await saveSchedule(
      uid,
      {
        classId: cls.id,
        className: cls.name,
        subject: subject || subjects[0],
        dayOfWeek,
        periodStart: pStart,
        periodEnd: pEnd,
        timeStart: timeStart.trim() || '07:30',
        timeEnd: timeEnd.trim() || '09:30',
        room: room.trim(),
        topicNote: topicNote.trim(),
      },
      editing?.id
    );
    await onRefreshAll();
    setShowForm(false);
  } finally {
    setSaving(false);
  }
};

const handleDelete = async (id: string) => {
  if (deletingId) return;
  setDeletingId(id);
  try {
    await deleteSchedule(id);
    await onRefreshAll();
  } finally {
    setDeletingId(null);
  }
};

return {
  classId,
  dayOfWeek,
  deletingId,
  editing,
  handleDelete,
  handleSave,
  openEditForm,
  openNewForm,
  periodEnd,
  periodStart,
  room,
  saving,
  setClassId,
  setDayOfWeek,
  setPeriodEnd,
  setPeriodStart,
  setRoom,
  setShowForm,
  setSubject,
  setTimeEnd,
  setTimeStart,
  setTopicNote,
  showForm,
  subject,
  timeEnd,
  timeStart,
  topicNote,
};
}
