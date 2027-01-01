import type { ModulAjar } from '../../types/pai';

interface ModulPreviewAppendixSectionProps {
  activeModul: ModulAjar;
}

export function ModulPreviewAppendixSection({
  activeModul,
}: ModulPreviewAppendixSectionProps) {
  return (
    <section className="space-y-3">
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 bg-slate-100 px-3 py-2 rounded-lg">
        C. Lampiran
      </h4>
      <div className="space-y-3 text-xs sm:text-sm text-slate-800 leading-relaxed">
        <div>
          <p className="font-bold text-slate-900">
            1. Bahan Bacaan Guru dan Peserta Didik
          </p>
          <p className="whitespace-pre-line text-slate-700 mt-0.5">
            {activeModul.bahanBacaan}
          </p>
        </div>
        <div>
          <p className="font-bold text-slate-900">2. Glosarium</p>
          <p className="whitespace-pre-line text-slate-700 mt-0.5">
            {activeModul.glosarium}
          </p>
        </div>
        <div>
          <p className="font-bold text-slate-900">3. Daftar Pustaka</p>
          <p className="whitespace-pre-line text-slate-700 mt-0.5">
            {activeModul.daftarPustaka}
          </p>
        </div>
      </div>
    </section>
  );
}
