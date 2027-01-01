import { getSubjectTheme } from '../../lib/subjectTheme';
import type { Dispatch, FormEvent, SetStateAction } from 'react';

interface ProfileEditorFormProps {
  academicYear: string;
  handleSaveProfile: (e: FormEvent) => void;
  kktp: string;
  name: string;
  nip: string;
  savingProfile: boolean;
  schoolName: string;
  semester: 'Ganjil' | 'Genap';
  setAcademicYear: Dispatch<SetStateAction<string>>;
  setEditingProfile: Dispatch<SetStateAction<boolean>>;
  setKktp: Dispatch<SetStateAction<string>>;
  setName: Dispatch<SetStateAction<string>>;
  setNip: Dispatch<SetStateAction<string>>;
  setSchoolName: Dispatch<SetStateAction<string>>;
  setSemester: Dispatch<SetStateAction<'Ganjil' | 'Genap'>>;
  setSubjectsDraft: Dispatch<SetStateAction<string[]>>;
  subjectsDraft: string[];
}

export function ProfileEditorForm({
  academicYear,
  handleSaveProfile,
  kktp,
  name,
  nip,
  savingProfile,
  schoolName,
  semester,
  setAcademicYear,
  setEditingProfile,
  setKktp,
  setName,
  setNip,
  setSchoolName,
  setSemester,
  setSubjectsDraft,
  subjectsDraft,
}: ProfileEditorFormProps) {
  return (
    <form
      onSubmit={handleSaveProfile}
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Profil Guru &amp; Pengaturan Semester
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Identitas ini tampil pada kop ekspor absensi, daftar nilai, dan jurnal mengajar.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditingProfile(false)}
          className="text-sm text-slate-500 hover:text-slate-800"
        >
          Tutup
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Nama Lengkap &amp; Gelar *
          </label>
          <input
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Muhammad Akbar, S.Pd.I."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            NIP / NUPTK (Opsional)
          </label>
          <input
            type="text"
            maxLength={40}
            value={nip}
            onChange={(e) => setNip(e.target.value)}
            placeholder="Contoh: 198905122022211004"
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Nama Sekolah SMP *
          </label>
          <input
            type="text"
            required
            maxLength={160}
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder="Contoh: SMP Negeri 1 Bandung"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Tahun Ajaran
          </label>
          <input
            type="text"
            required
            maxLength={20}
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            placeholder="2026/2027"
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Semester Aktif
          </label>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="Ganjil">Ganjil</option>
            <option value="Genap">Genap</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            KKTP / Batas Ketuntasan (0–100)
          </label>
          <input
            type="number"
            min={0}
            max={100}
            required
            value={kktp}
            onChange={(e) => setKktp(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>

      <div className="border-t border-slate-100 pt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Mata Pelajaran yang Diampu *
            </label>
            <p className="text-xs text-slate-500">
              Setiap mata pelajaran memiliki pemisahan di Jadwal, Absensi, Daftar Nilai, dan Jurnal Mengajar.
            </p>
          </div>
          {subjectsDraft.length < 10 && (
            <button
              type="button"
              onClick={() => setSubjectsDraft((prev) => [...prev, ''])}
              className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
            >
              + Tambah Mapel
            </button>
          )}
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {subjectsDraft.map((subj, idx) => {
            const theme = getSubjectTheme(subj, subjectsDraft);
            return (
              <div key={idx} className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-xs shrink-0 ${theme.swatchBg}`}
                  aria-hidden="true"
                />
                <span className="text-xs font-mono text-slate-500 w-4 text-right tabular-nums">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={subj}
                  onChange={(e) =>
                    setSubjectsDraft((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item))
                    )
                  }
                  placeholder="Nama mata pelajaran"
                  className={`flex-1 px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 ${theme.borderTint} ${theme.surfaceTint}`}
                />
                {subjectsDraft.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSubjectsDraft((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="px-2.5 py-2 text-xs text-slate-500 hover:text-rose-600"
                  >
                    Hapus
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => setEditingProfile(false)}
          className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={savingProfile}
          className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors"
        >
          {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
        </button>
      </div>
    </form>
  );
}
