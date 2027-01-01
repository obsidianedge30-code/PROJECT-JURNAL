import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import { DAYS_OF_WEEK, type ClassRoom, type DayOfWeek, type TeachingSchedule } from '../../types/pai';

interface ScheduleFormPanelProps {
  classId: string;
  classes: ClassRoom[];
  dayOfWeek: DayOfWeek;
  editing: TeachingSchedule | null;
  formTheme: SubjectTheme;
  handleSave: (e: FormEvent) => void;
  periodEnd: string;
  periodStart: string;
  room: string;
  saving: boolean;
  setClassId: Dispatch<SetStateAction<string>>;
  setDayOfWeek: Dispatch<SetStateAction<DayOfWeek>>;
  setPeriodEnd: Dispatch<SetStateAction<string>>;
  setPeriodStart: Dispatch<SetStateAction<string>>;
  setRoom: Dispatch<SetStateAction<string>>;
  setShowForm: Dispatch<SetStateAction<boolean>>;
  setSubject: Dispatch<SetStateAction<string>>;
  setTimeEnd: Dispatch<SetStateAction<string>>;
  setTimeStart: Dispatch<SetStateAction<string>>;
  setTopicNote: Dispatch<SetStateAction<string>>;
  subject: string;
  subjects: string[];
  timeEnd: string;
  timeStart: string;
  topicNote: string;
}

import { ScheduleMoreFields } from './ScheduleMoreFields';
import { ScheduleSubjectPicker } from './ScheduleSubjectPicker';
import { ScheduleTimingFields } from './ScheduleTimingFields';

export function ScheduleFormPanel({
  classId,
  classes,
  dayOfWeek,
  editing,
  formTheme,
  handleSave,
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
  subject,
  subjects,
  timeEnd,
  timeStart,
  topicNote,
}: ScheduleFormPanelProps) {
  return (
    <form
      onSubmit={handleSave}
      className={`bg-white border rounded-xl p-6 space-y-4 ${formTheme.borderTint}`}
    >
      <h3 className={`text-base font-semibold ${formTheme.textAccent}`}>
        {editing ? 'Ubah Slot Jadwal Mengajar' : 'Tambah Slot Jadwal Mengajar'}
      </h3>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ScheduleSubjectPicker
          setSubject={setSubject}
          subject={subject}
          subjects={subjects}
        />
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">Hari *</label>
          <select
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {DAYS_OF_WEEK.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">Kelas *</label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>
        </div>
        <ScheduleTimingFields
          periodEnd={periodEnd}
          periodStart={periodStart}
          setPeriodEnd={setPeriodEnd}
          setPeriodStart={setPeriodStart}
          setTimeEnd={setTimeEnd}
          setTimeStart={setTimeStart}
          timeEnd={timeEnd}
          timeStart={timeStart}
        />
        <ScheduleMoreFields
          room={room}
          setRoom={setRoom}
          setTopicNote={setTopicNote}
          topicNote={topicNote}
        />
      </div>
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => setShowForm(false)}
          className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={saving}
          className={`px-4 py-2 text-sm font-medium disabled:opacity-60 rounded-lg transition-colors ${formTheme.solidButton}`}
        >
          {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
        </button>
      </div>
    </form>
  );
}
