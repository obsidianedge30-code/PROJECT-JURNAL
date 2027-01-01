import type { Dispatch, SetStateAction } from 'react';

interface LkpdTitleFieldsProps {
  formLkpdTitle: string;
  formTopicTitle: string;
  setFormLkpdTitle: Dispatch<SetStateAction<string>>;
  setFormTopicTitle: Dispatch<SetStateAction<string>>;
}

export function LkpdTitleFields({
  formLkpdTitle,
  formTopicTitle,
  setFormLkpdTitle,
  setFormTopicTitle,
}: LkpdTitleFieldsProps) {
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Judul Lembar Kerja (LKPD) *
        </label>
        <input
          type="text"
          required
          maxLength={180}
          value={formLkpdTitle}
          onChange={(e) => setFormLkpdTitle(e.target.value)}
          placeholder="LKPD Bab 1: ..."
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Materi Pokok *
        </label>
        <input
          type="text"
          required
          maxLength={160}
          value={formTopicTitle}
          onChange={(e) => setFormTopicTitle(e.target.value)}
          placeholder="Judul bab atau materi pokok"
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>
    </div>
  );
}
