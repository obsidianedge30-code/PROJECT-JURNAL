import type { Dispatch, SetStateAction } from 'react';

interface ModulClosingFieldsProps {
  formAsesmen: string;
  formBahanBacaan: string;
  formDaftarPustaka: string;
  formGlosarium: string;
  formKegiatan: string;
  formPengayaan: string;
  formRefleksi: string;
  setFormAsesmen: Dispatch<SetStateAction<string>>;
  setFormBahanBacaan: Dispatch<SetStateAction<string>>;
  setFormDaftarPustaka: Dispatch<SetStateAction<string>>;
  setFormGlosarium: Dispatch<SetStateAction<string>>;
  setFormKegiatan: Dispatch<SetStateAction<string>>;
  setFormPengayaan: Dispatch<SetStateAction<string>>;
  setFormRefleksi: Dispatch<SetStateAction<string>>;
}

export function ModulClosingFields({
  formAsesmen,
  formBahanBacaan,
  formDaftarPustaka,
  formGlosarium,
  formKegiatan,
  formPengayaan,
  formRefleksi,
  setFormAsesmen,
  setFormBahanBacaan,
  setFormDaftarPustaka,
  setFormGlosarium,
  setFormKegiatan,
  setFormPengayaan,
  setFormRefleksi,
}: ModulClosingFieldsProps) {
  return (
    <>
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Kegiatan Pembelajaran (Per Pertemuan)
        </label>
        <textarea
          rows={6}
          value={formKegiatan}
          onChange={(e) => setFormKegiatan(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-sans"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Asesmen</label>
          <textarea
            rows={3}
            value={formAsesmen}
            onChange={(e) => setFormAsesmen(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Pengayaan &amp; Remedial</label>
          <textarea
            rows={3}
            value={formPengayaan}
            onChange={(e) => setFormPengayaan(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Refleksi</label>
          <textarea
            rows={3}
            value={formRefleksi}
            onChange={(e) => setFormRefleksi(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Bahan Bacaan</label>
          <textarea
            rows={3}
            value={formBahanBacaan}
            onChange={(e) => setFormBahanBacaan(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Glosarium</label>
          <textarea
            rows={3}
            value={formGlosarium}
            onChange={(e) => setFormGlosarium(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Daftar Pustaka</label>
        <textarea
          rows={2}
          value={formDaftarPustaka}
          onChange={(e) => setFormDaftarPustaka(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>
    </>
  );
}
