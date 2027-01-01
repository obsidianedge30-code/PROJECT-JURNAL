import type { Dispatch, SetStateAction } from 'react';

interface ModulPlanningFieldsProps {
  formCp: string;
  formKompetensiAwal: string;
  formPemahaman: string;
  formPemantik: string;
  formProfilPelajar: string;
  formSaranaPrasarana: string;
  formTujuan: string;
  setFormCp: Dispatch<SetStateAction<string>>;
  setFormKompetensiAwal: Dispatch<SetStateAction<string>>;
  setFormPemahaman: Dispatch<SetStateAction<string>>;
  setFormPemantik: Dispatch<SetStateAction<string>>;
  setFormProfilPelajar: Dispatch<SetStateAction<string>>;
  setFormSaranaPrasarana: Dispatch<SetStateAction<string>>;
  setFormTujuan: Dispatch<SetStateAction<string>>;
}

export function ModulPlanningFields({
  formCp,
  formKompetensiAwal,
  formPemahaman,
  formPemantik,
  formProfilPelajar,
  formSaranaPrasarana,
  formTujuan,
  setFormCp,
  setFormKompetensiAwal,
  setFormPemahaman,
  setFormPemantik,
  setFormProfilPelajar,
  setFormSaranaPrasarana,
  setFormTujuan,
}: ModulPlanningFieldsProps) {
  return (
    <>
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Kompetensi Awal</label>
        <textarea
          rows={2}
          value={formKompetensiAwal}
          onChange={(e) => setFormKompetensiAwal(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Profil Pelajar Pancasila &amp; PPRA</label>
          <textarea
            rows={2}
            value={formProfilPelajar}
            onChange={(e) => setFormProfilPelajar(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Sarana &amp; Prasarana</label>
          <textarea
            rows={2}
            value={formSaranaPrasarana}
            onChange={(e) => setFormSaranaPrasarana(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Capaian Pembelajaran (CP / KD)</label>
          <textarea
            rows={3}
            value={formCp}
            onChange={(e) => setFormCp(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Tujuan Pembelajaran</label>
          <textarea
            rows={3}
            value={formTujuan}
            onChange={(e) => setFormTujuan(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Pemahaman Bermakna</label>
          <textarea
            rows={2}
            value={formPemahaman}
            onChange={(e) => setFormPemahaman(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Pertanyaan Pemantik</label>
          <textarea
            rows={2}
            value={formPemantik}
            onChange={(e) => setFormPemantik(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
      </div>
    </>
  );
}
