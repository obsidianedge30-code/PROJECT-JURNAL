import type { Dispatch, SetStateAction } from 'react';

interface LkpdPlanningFieldsProps {
  formCompetencyBasic: string;
  formIndicators: string;
  formObjectives: string;
  setFormCompetencyBasic: Dispatch<SetStateAction<string>>;
  setFormIndicators: Dispatch<SetStateAction<string>>;
  setFormObjectives: Dispatch<SetStateAction<string>>;
}

export function LkpdPlanningFields({
  formCompetencyBasic,
  formIndicators,
  formObjectives,
  setFormCompetencyBasic,
  setFormIndicators,
  setFormObjectives,
}: LkpdPlanningFieldsProps) {
  return (
    <>
    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1">
        Kompetensi Dasar (KD) *
      </label>
      <textarea
        rows={2}
        required
        maxLength={800}
        value={formCompetencyBasic}
        onChange={(e) => setFormCompetencyBasic(e.target.value)}
        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
      />
    </div>

    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1">
        Indikator Pencapaian Kompetensi (IPK) *
      </label>
      <textarea
        rows={3}
        required
        maxLength={1500}
        value={formIndicators}
        onChange={(e) => setFormIndicators(e.target.value)}
        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
      />
    </div>

    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1">
        Tujuan Pembelajaran *
      </label>
      <textarea
        rows={2}
        required
        maxLength={1200}
        value={formObjectives}
        onChange={(e) => setFormObjectives(e.target.value)}
        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
      />
    </div>
    </>
  );
}
