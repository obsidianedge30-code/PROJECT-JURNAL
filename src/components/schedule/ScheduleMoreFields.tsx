import type { Dispatch, SetStateAction } from 'react';

interface ScheduleMoreFieldsProps {
  room: string;
  setRoom: Dispatch<SetStateAction<string>>;
  setTopicNote: Dispatch<SetStateAction<string>>;
  topicNote: string;
}

export function ScheduleMoreFields({
  room,
  setRoom,
  setTopicNote,
  topicNote,
}: ScheduleMoreFieldsProps) {
  return (
    <>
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
    </>
  );
}
