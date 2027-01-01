import type { ModulAjar } from '../../types/pai';

interface ModulPreviewCoreSectionProps {
  activeModul: ModulAjar;
}

export function ModulPreviewCoreSection({
  activeModul,
}: ModulPreviewCoreSectionProps) {
  return (
    <section className="space-y-4">
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 bg-slate-100 px-3 py-2 rounded-lg">
        B. Komponen Inti
      </h4>
      <div className="space-y-3 text-xs sm:text-sm text-slate-800 leading-relaxed">
        <div>
          <p className="font-bold text-slate-900">
            1. Capaian Pembelajaran / Kompetensi Dasar
          </p>
          <p className="whitespace-pre-line text-slate-700 mt-0.5">
            {activeModul.capaianPembelajaran}
          </p>
        </div>
        <div>
          <p className="font-bold text-slate-900">2. Tujuan Pembelajaran</p>
          <p className="whitespace-pre-line text-slate-700 mt-0.5">
            {activeModul.tujuanPembelajaran}
          </p>
        </div>
        <div>
          <p className="font-bold text-slate-900">3. Pemahaman Bermakna</p>
          <p className="whitespace-pre-line text-slate-700 mt-0.5">
            {activeModul.pemahamanBermakna}
          </p>
        </div>
        <div>
          <p className="font-bold text-slate-900">4. Pertanyaan Pemantik</p>
          <p className="whitespace-pre-line text-slate-700 mt-0.5">
            {activeModul.pertanyaanPemantik}
          </p>
        </div>
        <div>
          <p className="font-bold text-slate-900 mb-1.5">
            5. Kegiatan Pembelajaran ({activeModul.meetingCount} Pertemuan)
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 whitespace-pre-line text-xs sm:text-sm text-slate-800 leading-relaxed">
            {activeModul.kegiatanPembelajaran}
          </div>
        </div>
        <div>
          <p className="font-bold text-slate-900">6. Asesmen</p>
          <p className="whitespace-pre-line text-slate-700 mt-0.5">
            {activeModul.asesmen}
          </p>
        </div>
        <div>
          <p className="font-bold text-slate-900">7. Pengayaan dan Remedial</p>
          <p className="whitespace-pre-line text-slate-700 mt-0.5">
            {activeModul.pengayaanRemedial}
          </p>
        </div>
        <div>
          <p className="font-bold text-slate-900">
            8. Refleksi Guru dan Peserta Didik
          </p>
          <p className="whitespace-pre-line text-slate-700 mt-0.5">
            {activeModul.refleksi}
          </p>
        </div>
      </div>
    </section>
  );
}
