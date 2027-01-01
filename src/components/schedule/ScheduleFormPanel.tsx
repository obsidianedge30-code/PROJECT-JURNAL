import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import { DAYS_OF_WEEK, type ClassRoom, type DayOfWeek, type TeachingSchedule } from '../../types/pai';
import { getSubjectTheme } from '../../lib/subjectTheme';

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
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Mata Pelajaran *
          </label>
          {subjects.length <= 4 ? (
            <div className="flex flex-wrap gap-2">
              {subjects.map((subj) => {
                const theme = getSubjectTheme(subj, subjects);
                const selected = subject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSubject(subj)}
                    className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      selected ? theme.activeSegment : theme.inactiveSegment
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-xs shrink-0 ${selected ? 'bg-white' : theme.swatchBg}`}
                      aria-hidden="true"
                    />
                    <span>{subj}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {subjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          )}
        </div>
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
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Jam Pelajaran (Ke-)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={14}
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
            <span className="text-slate-400">–</span>
            <input
              type="number"
              min={1}
              max={14}
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Rentang Waktu (WIB/WITA/WIT)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={timeStart}
              onChange={(e) => setTimeStart(e.target.value)}
              className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
            <span className="text-slate-400">–</span>
            <input
              type="time"
              value={timeEnd}
              onChange={(e) => setTimeEnd(e.target.value)}
              className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Ruang / Tempat (Opsional)
          </label>
          <input
            type="text"
            maxLength={60}
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="Contoh: Ruang 7A atau Musala"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Catatan Materi Mingguan (Opsional)
          </label>
          <input
            type="text"
            maxLength={200}
            value={topicNote}
            onChange={(e) => setTopicNote(e.target.value)}
            placeholder="Contoh: Tahsin & Tadarus"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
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
