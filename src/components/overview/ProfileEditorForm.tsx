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

import { ProfileIdentityFields } from './ProfileIdentityFields';
import { ProfileSubjectsEditor } from './ProfileSubjectsEditor';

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

      <ProfileIdentityFields
        academicYear={academicYear}
        kktp={kktp}
        name={name}
        nip={nip}
        schoolName={schoolName}
        semester={semester}
        setAcademicYear={setAcademicYear}
        setKktp={setKktp}
        setName={setName}
        setNip={setNip}
        setSchoolName={setSchoolName}
        setSemester={setSemester}
      />

      <ProfileSubjectsEditor
        setSubjectsDraft={setSubjectsDraft}
        subjectsDraft={subjectsDraft}
      />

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
