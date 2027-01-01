import type { Dispatch, SetStateAction } from 'react';

interface JournalTextFieldsProps {
  jActivities: string;
  jFollowUp: string;
  jObjective: string;
  jReflection: string;
  jTopic: string;
  setJActivities: Dispatch<SetStateAction<string>>;
  setJFollowUp: Dispatch<SetStateAction<string>>;
  setJObjective: Dispatch<SetStateAction<string>>;
  setJReflection: Dispatch<SetStateAction<string>>;
  setJTopic: Dispatch<SetStateAction<string>>;
}

export function JournalTextFields({
  jActivities,
  jFollowUp,
  jObjective,
  jReflection,
  jTopic,
  setJActivities,
  setJFollowUp,
  setJObjective,
  setJReflection,
  setJTopic,
}: JournalTextFieldsProps) {
  return (
    <>
    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1">
        Topik / Materi Pokok *
      </label>
      <input
        type="text"
        required
        maxLength={160}
        value={jTopic}
        onChange={(e) => setJTopic(e.target.value)}
        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
      />
    </div>

    <div className="grid sm:grid-cols-2 gap-3">
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Tujuan Pembelajaran *
        </label>
        <textarea
          rows={3}
          required
          maxLength={500}
          value={jObjective}
          onChange={(e) => setJObjective(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Kegiatan Pembelajaran *
        </label>
        <textarea
          rows={3}
          required
          maxLength={1000}
          value={jActivities}
          onChange={(e) => setJActivities(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>
    </div>

    <div className="grid sm:grid-cols-2 gap-3">
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Refleksi</label>
        <textarea
          rows={2}
          maxLength={600}
          value={jReflection}
          onChange={(e) => setJReflection(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Tindak Lanjut</label>
        <textarea
          rows={2}
          maxLength={400}
          value={jFollowUp}
          onChange={(e) => setJFollowUp(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>
    </div>
    </>
  );
}
