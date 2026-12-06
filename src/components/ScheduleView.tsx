import { useMemo, useState } from 'react';
import { CalendarDays, ClipboardCheck, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { deleteSchedule, saveSchedule } from '../lib/firestoreService';
import { getSubjectTheme } from '../lib/subjectTheme';
import {
  DAYS_OF_WEEK,
  type ClassRoom,
  type DayOfWeek,
  type TeachingSchedule,
  type WorkspaceTab,
} from '../types/pai';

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

  const filtered = useMemo(() => {
    return schedules.filter((s) => {
      if (filterClassId !== 'all' && s.classId !== filterClassId) return false;
      const schSubject = s.subject || subjects[0];
      if (filterSubject !== 'all' && schSubject !== filterSubject) return false;
      return true;
    });
  }, [schedules, filterClassId, filterSubject, subjects]);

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

  const handleSave = async (e: React.FormEvent) => {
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

  const formTheme = getSubjectTheme(subject, subjects);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Jadwal Mengajar Mingguan</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Langkah 2: Atur jam mengajar per hari, kelas, dan mata pelajaran (Senin–Sabtu).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {classes.length > 0 && (
            <select
              value={filterClassId}
              onChange={(e) => setFilterClassId(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Kelas {c.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={classes.length === 0}
            onClick={() => openNewForm()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Jadwal</span>
          </button>
        </div>
      </div>

      {/* Contrasting Subject Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterSubject('all')}
          className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
            filterSubject === 'all'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
          }`}
        >
          Semua Mapel
        </button>
        {subjects.map((subj) => {
          const theme = getSubjectTheme(subj, subjects);
          const active = filterSubject === subj;
          return (
            <button
              key={subj}
              type="button"
              onClick={() => setFilterSubject(subj)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                active ? theme.activeSegment : theme.inactiveSegment
              }`}
            >
              <span
                className={`w-2 h-2 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
                aria-hidden="true"
              />
              <span>{subj}</span>
            </button>
          );
        })}
      </div>

      {classes.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-amber-900">
            Sebelum membuat jadwal mengajar, daftarkan minimal satu kelas terlebih dahulu di menu Kelas &amp; Siswa.
          </p>
          <button
            type="button"
            onClick={() => onNavigateWithClass('kelas', '')}
            className="px-4 py-2 text-xs font-medium text-white bg-amber-700 hover:bg-amber-800 rounded-lg whitespace-nowrap shrink-0"
          >
            Ke Menu Kelas &amp; Siswa
          </button>
        </div>
      )}

      {showForm && classes.length > 0 && (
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
      )}

      {/* Weekly Grid */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {DAYS_OF_WEEK.map((day) => {
          const dayItems = filtered
            .filter((s) => s.dayOfWeek === day)
            .sort((a, b) => a.periodStart - b.periodStart);

          return (
            <div
              key={day}
              className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-emerald-700" />
                  <h3 className="text-sm font-semibold text-slate-900">{day}</h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 tabular-nums">
                    {dayItems.length} jadwal
                  </span>
                  {classes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => openNewForm(day)}
                      className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
                    >
                      + Tambah
                    </button>
                  )}
                </div>
              </div>

              {dayItems.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Belum ada jadwal di hari {day}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {dayItems.map((item) => {
                    const itemSubject = item.subject || subjects[0];
                    const theme = getSubjectTheme(itemSubject, subjects);
                    return (
                      <div key={item.id} className={`p-4 space-y-2.5 transition-colors ${theme.rowTint}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              Kelas {item.className}
                            </p>
                            <p className={`inline-flex items-center gap-1.5 text-xs font-semibold mt-0.5 ${theme.subTextAccent}`}>
                              <span className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`} aria-hidden="true" />
                              <span>{itemSubject}</span>
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5 tabular-nums font-mono">
                              Jam {item.periodStart}–{item.periodEnd} · {item.timeStart}–{item.timeEnd}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditForm(item)}
                              aria-label="Ubah jadwal"
                              className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === item.id}
                              onClick={() => handleDelete(item.id)}
                              aria-label="Hapus jadwal"
                              className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        {(item.room || item.topicNote) && (
                          <p className="text-xs text-slate-600">
                            {[item.room, item.topicNote].filter(Boolean).join(' · ')}
                          </p>
                        )}
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => onNavigateWithClass('absensi', item.classId, itemSubject)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${theme.softButton}`}
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" />
                            <span>Absen</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigateWithClass('jurnal', item.classId, itemSubject)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Jurnal</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
