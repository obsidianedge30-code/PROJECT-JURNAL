import type { LkpdWorksheet } from '../../types/pai';

interface LkpdSheetSectionsProps {
  activeLkpd: LkpdWorksheet;
  includeRubricInPrint: boolean;
}

export function LkpdSheetSections({
  activeLkpd,
  includeRubricInPrint,
}: LkpdSheetSectionsProps) {
  return (
    <>
    {/* A. Materi Pokok, KD & IPK */}
    <div className="space-y-3 border border-slate-200 rounded-lg p-4">
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
        A. Materi Pokok, Kompetensi Dasar &amp; Indikator Pencapaian Kompetensi
      </h4>
      <div className="space-y-2.5 text-xs sm:text-sm text-slate-800">
        <div>
          <span className="font-semibold text-slate-900">Materi Pokok: </span>
          <span>{activeLkpd.topicTitle}</span>
        </div>
        <div>
          <p className="font-semibold text-slate-900">
            Kompetensi Dasar (KD) {activeLkpd.kdCode ? `(${activeLkpd.kdCode})` : ''}:
          </p>
          <p className="text-slate-700 whitespace-pre-line leading-relaxed mt-0.5">
            {activeLkpd.competencyBasic}
          </p>
        </div>
        <div>
          <p className="font-semibold text-slate-900">
            Indikator Pencapaian Kompetensi (IPK):
          </p>
          <p className="text-slate-700 whitespace-pre-line leading-relaxed mt-0.5">
            {activeLkpd.indicators}
          </p>
        </div>
      </div>
    </div>

    {/* B. Tujuan Pembelajaran */}
    <div className="space-y-1.5">
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
        B. Tujuan Pembelajaran
      </h4>
      <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
        {activeLkpd.learningObjectives}
      </p>
    </div>

    {/* C. Alat, Bahan & Sumber */}
    {activeLkpd.toolsAndMaterials && (
      <div className="space-y-1.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          C. Alat, Bahan &amp; Sumber Belajar
        </h4>
        <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
          {activeLkpd.toolsAndMaterials}
        </p>
      </div>
    )}

    {/* D. Petunjuk / Langkah Kerja */}
    <div className="space-y-1.5">
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
        {activeLkpd.toolsAndMaterials ? 'D.' : 'C.'} Petunjuk &amp; Langkah Kerja
      </h4>
      <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
        {activeLkpd.workSteps}
      </p>
    </div>

    {/* E. Tugas, Aktivitas & Soal LKPD */}
    <div className="space-y-3 border-t border-slate-200 pt-4">
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
        {activeLkpd.toolsAndMaterials ? 'E.' : 'D.'} Aktivitas &amp; Pertanyaan Siswa
      </h4>
      <div className="text-xs sm:text-sm text-slate-900 whitespace-pre-line leading-relaxed bg-slate-50/60 print:bg-white border border-slate-200 rounded-lg p-4">
        {activeLkpd.activitiesAndQuestions}
      </div>
      <div className="hidden print:block border border-dashed border-slate-300 rounded-lg p-4 min-h-[140px]">
        <p className="text-[11px] font-semibold text-slate-500">
          Lembar Jawaban Siswa:
        </p>
      </div>
    </div>

    {/* F. Rubrik Penilaian (Guru) */}
    <div
      className={`space-y-2 border-t border-slate-200 pt-4 ${
        includeRubricInPrint ? '' : 'no-print'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Rubrik &amp; Pedoman Penilaian (Guru)
        </h4>
        {!includeRubricInPrint && (
          <span className="text-[11px] text-slate-400">
            Disembunyikan saat mencetak lembar siswa
          </span>
        )}
      </div>
      <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
        {activeLkpd.assessmentRubric}
      </p>
    </div>
    </>
  );
}
