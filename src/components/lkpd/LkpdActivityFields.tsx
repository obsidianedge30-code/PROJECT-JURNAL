import type { Dispatch, SetStateAction } from 'react';

interface LkpdActivityFieldsProps {
  formActivities: string;
  formRubric: string;
  formSteps: string;
  formTools: string;
  setFormActivities: Dispatch<SetStateAction<string>>;
  setFormRubric: Dispatch<SetStateAction<string>>;
  setFormSteps: Dispatch<SetStateAction<string>>;
  setFormTools: Dispatch<SetStateAction<string>>;
}

export function LkpdActivityFields({
  formActivities,
  formRubric,
  formSteps,
  formTools,
  setFormActivities,
  setFormRubric,
  setFormSteps,
  setFormTools,
}: LkpdActivityFieldsProps) {
  return (
    <>
    <div className="grid sm:grid-cols-2 gap-3">
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Alat &amp; Bahan (Opsional)
        </label>
        <textarea
          rows={3}
          maxLength={600}
          value={formTools}
          onChange={(e) => setFormTools(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Langkah Kerja Siswa *
        </label>
        <textarea
          rows={3}
          required
          maxLength={1800}
          value={formSteps}
          onChange={(e) => setFormSteps(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>
    </div>

    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1">
        Aktivitas &amp; Pertanyaan LKPD *
      </label>
      <textarea
        rows={6}
        required
        maxLength={4500}
        value={formActivities}
        onChange={(e) => setFormActivities(e.target.value)}
        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
      />
    </div>

    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1">
        Rubrik &amp; Pedoman Penilaian *
      </label>
      <textarea
        rows={3}
        required
        maxLength={1800}
        value={formRubric}
        onChange={(e) => setFormRubric(e.target.value)}
        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
      />
    </div>
    </>
  );
}
