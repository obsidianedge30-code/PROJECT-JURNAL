import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { KALDIK_CATEGORIES } from '../../types/pai';
import type { KaldikCategory, KaldikEvent } from '../../types/pai';

interface KaldikFormProps {
  editing: KaldikEvent | null;
  formAcademicYear: string;
  formCategory: KaldikCategory;
  formEndDate: string;
  formNotes: string;
  formSemester: 'Ganjil' | 'Genap';
  formStartDate: string;
  formTitle: string;
  handleSaveSingle: (e: FormEvent) => void;
  savingSingle: boolean;
  setFormAcademicYear: Dispatch<SetStateAction<string>>;
  setFormCategory: Dispatch<SetStateAction<KaldikCategory>>;
  setFormEndDate: Dispatch<SetStateAction<string>>;
  setFormNotes: Dispatch<SetStateAction<string>>;
  setFormSemester: Dispatch<SetStateAction<'Ganjil' | 'Genap'>>;
  setFormStartDate: Dispatch<SetStateAction<string>>;
  setFormTitle: Dispatch<SetStateAction<string>>;
  setShowForm: Dispatch<SetStateAction<boolean>>;
}

export function KaldikEventForm({
  editing,
  formAcademicYear,
  formCategory,
  formEndDate,
  formNotes,
  formSemester,
  formStartDate,
  formTitle,
  handleSaveSingle,
  savingSingle,
  setFormAcademicYear,
  setFormCategory,
  setFormEndDate,
  setFormNotes,
  setFormSemester,
  setFormStartDate,
  setFormTitle,
  setShowForm,
}: KaldikFormProps) {
  return (
    <form
      onSubmit={handleSaveSingle}
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 no-print"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="text-base font-semibold text-slate-900">
          {editing ? 'Ubah Agenda Kalender Pendidikan' : 'Tambah Agenda Kalender Pendidikan'}
        </h3>
        <button
          type="button"
          onClick={() => setShowForm(false)}
          className="text-xs text-slate-500 hover:text-slate-900"
        >
          Tutup
        </button>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Nama Kegiatan / Hari Libur *
          </label>
          <input
            type="text"
            required
            maxLength={140}
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            placeholder="Contoh: Sumatif Tengah Semester (STS) Ganjil"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Kategori *
          </label>
          <select
            value={formCategory}
            onChange={(e) => setFormCategory(e.target.value as KaldikCategory)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {KALDIK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Tanggal Mulai *
          </label>
          <input
            type="date"
            required
            value={formStartDate}
            onChange={(e) => {
              setFormStartDate(e.target.value);
              if (!formEndDate || formEndDate < e.target.value) {
                setFormEndDate(e.target.value);
              }
              const month = Number(e.target.value.slice(5, 7));
              if (month >= 1 && month <= 12) {
                setFormSemester(month >= 7 ? 'Ganjil' : 'Genap');
              }
            }}
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Tanggal Selesai *
          </label>
          <input
            type="date"
            required
            min={formStartDate}
            value={formEndDate}
            onChange={(e) => setFormEndDate(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Semester
            </label>
            <select
              value={formSemester}
              onChange={(e) => setFormSemester(e.target.value as 'Ganjil' | 'Genap')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Tahun Ajaran
            </label>
            <input
              type="text"
              required
              maxLength={20}
              value={formAcademicYear}
              onChange={(e) => setFormAcademicYear(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Keterangan Tambahan (Opsional)
          </label>
          <input
            type="text"
            maxLength={300}
            value={formNotes}
            onChange={(e) => setFormNotes(e.target.value)}
            placeholder="Contoh: Berlaku untuk Kelas VII, VIII, dan IX"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => setShowForm(false)}
          className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={savingSingle}
          className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors"
        >
          {savingSingle ? 'Menyimpan...' : 'Simpan Agenda'}
        </button>
      </div>
    </form>
  );
}
