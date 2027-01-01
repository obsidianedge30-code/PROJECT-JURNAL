import { getSubjectTheme } from '../../lib/subjectTheme';
import type { Dispatch, SetStateAction } from 'react';
import { PAI_ELEMENTS, subjectUsesPaiElements } from '../../types/pai';
import type { ElementPai } from '../../types/pai';

interface CurriculumIdentityFieldsProps {
  allocationJp: string;
  elementPai: ElementPai;
  formUsesElements: boolean;
  gradeLevel: '7' | '8' | '9';
  kdCode: string;
  semester: 'Ganjil' | 'Genap';
  setAllocationJp: Dispatch<SetStateAction<string>>;
  setElementPai: Dispatch<SetStateAction<ElementPai>>;
  setGradeLevel: Dispatch<SetStateAction<'7' | '8' | '9'>>;
  setKdCode: Dispatch<SetStateAction<string>>;
  setSemester: Dispatch<SetStateAction<'Ganjil' | 'Genap'>>;
  setSubject: Dispatch<SetStateAction<string>>;
  subject: string;
  subjects: string[];
}

export function CurriculumIdentityFields({
  allocationJp,
  elementPai,
  formUsesElements,
  gradeLevel,
  kdCode,
  semester,
  setAllocationJp,
  setElementPai,
  setGradeLevel,
  setKdCode,
  setSemester,
  setSubject,
  subject,
  subjects,
}: CurriculumIdentityFieldsProps) {
  return (
  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <div className="sm:col-span-2">
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        Mata Pelajaran *
      </label>
      {subjects.length <= 4 ? (
        <div className="flex flex-wrap gap-2">
          {subjects.map((subj) => {
            const theme = getSubjectTheme(subj, subjects);
            const selected = subject === subj;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => {
                  setSubject(subj);
                  if (!subjectUsesPaiElements(subj)) {
                    setElementPai('Umum');
                  } else if (elementPai === 'Umum') {
                    setElementPai("Al-Qur'an dan Hadis");
                  }
                }}
                className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  selected ? theme.activeSegment : theme.inactiveSegment
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-xs shrink-0 ${selected ? 'bg-white' : theme.swatchBg}`}
                  aria-hidden="true"
                />
                <span>{subj}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <select
          value={subject}
          onChange={(e) => {
            const nextSubj = e.target.value;
            setSubject(nextSubj);
            if (!subjectUsesPaiElements(nextSubj)) {
              setElementPai('Umum');
            } else if (elementPai === 'Umum') {
              setElementPai("Al-Qur'an dan Hadis");
            }
          }}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          {subjects.map((subj) => (
            <option key={subj} value={subj}>
              {subj}
            </option>
          ))}
        </select>
      )}
    </div>

    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        Jenjang Kelas *
      </label>
      <select
        value={gradeLevel}
        onChange={(e) => setGradeLevel(e.target.value as '7' | '8' | '9')}
        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
      >
        <option value="7">Kelas VII (7)</option>
        <option value="8">Kelas VIII (8)</option>
        <option value="9">Kelas IX (9)</option>
      </select>
    </div>

    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        Semester *
      </label>
      <select
        value={semester}
        onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
      >
        <option value="Ganjil">Ganjil</option>
        <option value="Genap">Genap</option>
      </select>
    </div>

    {formUsesElements && (
      <div className="sm:col-span-2">
        <label className="block text-xs font-medium text-slate-700 mb-1.5">
          Elemen PAI *
        </label>
        <select
          value={elementPai === 'Umum' ? "Al-Qur'an dan Hadis" : elementPai}
          onChange={(e) => setElementPai(e.target.value as ElementPai)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          {PAI_ELEMENTS.map((el) => (
            <option key={el} value={el}>
              {el}
            </option>
          ))}
        </select>
      </div>
    )}

    <div className={formUsesElements ? '' : 'sm:col-span-2'}>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        Kode KD / ATP (Opsional)
      </label>
      <input
        type="text"
        maxLength={30}
        value={kdCode}
        onChange={(e) => setKdCode(e.target.value)}
        placeholder="Contoh: 3.1 / 4.1"
        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
      />
    </div>

    <div className={formUsesElements ? '' : 'sm:col-span-2'}>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        Alokasi Waktu (JP) *
      </label>
      <input
        type="number"
        required
        min={1}
        max={60}
        value={allocationJp}
        onChange={(e) => setAllocationJp(e.target.value)}
        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
      />
    </div>
  </div>
  );
}
