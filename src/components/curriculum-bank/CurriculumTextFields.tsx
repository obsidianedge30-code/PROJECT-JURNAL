import type { Dispatch, SetStateAction } from 'react';

interface CurriculumTextFieldsProps {
  competencyBasic: string;
  indicators: string;
  setCompetencyBasic: Dispatch<SetStateAction<string>>;
  setIndicators: Dispatch<SetStateAction<string>>;
  setSubMaterials: Dispatch<SetStateAction<string>>;
  setTopicTitle: Dispatch<SetStateAction<string>>;
  subMaterials: string;
  topicTitle: string;
}

export function CurriculumTextFields({
  competencyBasic,
  indicators,
  setCompetencyBasic,
  setIndicators,
  setSubMaterials,
  setTopicTitle,
  subMaterials,
  topicTitle,
}: CurriculumTextFieldsProps) {
  return (
  <div className="space-y-4">
    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        1. Materi Pokok / Judul Bab *
      </label>
      <input
        type="text"
        required
        maxLength={160}
        value={topicTitle}
        onChange={(e) => setTopicTitle(e.target.value)}
        placeholder="Contoh: Hukum Bacaan Mad Thabi'i dan Mad Far'i"
        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
      />
    </div>

    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        2. Kompetensi Dasar (KD) / Capaian Pembelajaran *
      </label>
      <textarea
        rows={3}
        required
        maxLength={800}
        value={competencyBasic}
        onChange={(e) => setCompetencyBasic(e.target.value)}
        placeholder="Tuliskan rumusan Kompetensi Dasar (KD) pengetahuan dan keterampilan..."
        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
      />
    </div>

    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        3. Indikator Pencapaian Kompetensi (IPK) — pisahkan per baris *
      </label>
      <textarea
        rows={4}
        required
        maxLength={1500}
        value={indicators}
        onChange={(e) => setIndicators(e.target.value)}
        placeholder={
          '3.1.1 Menjelaskan pengertian...\n3.1.2 Mengidentifikasi hukum bacaan...\n4.1.1 Mempraktikkan bacaan dengan tartil...'
        }
        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
      />
    </div>

    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        4. Rincian Sub-Materi / Pokok Bahasan (Opsional)
      </label>
      <textarea
        rows={3}
        maxLength={1500}
        value={subMaterials}
        onChange={(e) => setSubMaterials(e.target.value)}
        placeholder="• Pengertian dan dalil naqli&#10;• Contoh penerapan di kehidupan sehari-hari"
        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
      />
    </div>
  </div>
  );
}
