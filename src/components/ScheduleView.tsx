import { useMemo, useState } from 'react';
import { getSubjectTheme } from '../lib/subjectTheme';
import { EmptyClassesBanner } from './schedule/EmptyClassesBanner';
import { ScheduleFormPanel } from './schedule/ScheduleFormPanel';
import { ScheduleHeader } from './schedule/ScheduleHeader';
import { ScheduleSubjectFilter } from './schedule/ScheduleSubjectFilter';
import { useScheduleForm } from './schedule/useScheduleForm';
import { WeeklyScheduleGrid } from './schedule/WeeklyScheduleGrid';
import { type ClassRoom, type TeachingSchedule, type WorkspaceTab } from '../types/pai';

interface ScheduleViewProps {
  uid: string;
  subjects: string[];
  classes: ClassRoom[];
  schedules: TeachingSchedule[];
  onRefreshAll: () => Promise<void>;
  onNavigateWithClass: (tab: WorkspaceTab, classId: string, subject?: string) => void;
}

export function ScheduleView({
  uid,
  subjects,
  classes,
  schedules,
  onRefreshAll,
  onNavigateWithClass,
}: ScheduleViewProps) {
  const [filterClassId, setFilterClassId] = useState<string>('all');
  const [filterSubject, setFilterSubject] = useState<string>('all');

  const filtered = useMemo(() => {
    return schedules.filter((s) => {
      if (filterClassId !== 'all' && s.classId !== filterClassId) return false;
      const schSubject = s.subject || subjects[0];
      if (filterSubject !== 'all' && schSubject !== filterSubject) return false;
      return true;
    });
  }, [schedules, filterClassId, filterSubject, subjects]);


  const {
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
  } = useScheduleForm({ classes, filterSubject, onRefreshAll, subjects, uid });

  const formTheme = getSubjectTheme(subject, subjects);

  return (
    <div className="space-y-6">
      <ScheduleHeader
        classes={classes}
        filterClassId={filterClassId}
        openNewForm={openNewForm}
        setFilterClassId={setFilterClassId}
      />

      {/* Contrasting Subject Filter Bar */}
      <ScheduleSubjectFilter
        filterSubject={filterSubject}
        setFilterSubject={setFilterSubject}
        subjects={subjects}
      />

      {classes.length === 0 && (
        <EmptyClassesBanner
          onNavigateWithClass={onNavigateWithClass}
        />
      )}

      {showForm && classes.length > 0 && (
        <ScheduleFormPanel
          classId={classId}
          classes={classes}
          dayOfWeek={dayOfWeek}
          editing={editing}
          formTheme={formTheme}
          handleSave={handleSave}
          periodEnd={periodEnd}
          periodStart={periodStart}
          room={room}
          saving={saving}
          setClassId={setClassId}
          setDayOfWeek={setDayOfWeek}
          setPeriodEnd={setPeriodEnd}
          setPeriodStart={setPeriodStart}
          setRoom={setRoom}
          setShowForm={setShowForm}
          setSubject={setSubject}
          setTimeEnd={setTimeEnd}
          setTimeStart={setTimeStart}
          setTopicNote={setTopicNote}
          subject={subject}
          subjects={subjects}
          timeEnd={timeEnd}
          timeStart={timeStart}
          topicNote={topicNote}
        />
      )}

      {/* Weekly Grid */}
      <WeeklyScheduleGrid
        classes={classes}
        deletingId={deletingId}
        filtered={filtered}
        handleDelete={handleDelete}
        onNavigateWithClass={onNavigateWithClass}
        openEditForm={openEditForm}
        openNewForm={openNewForm}
        subjects={subjects}
      />
    </div>
  );
}
