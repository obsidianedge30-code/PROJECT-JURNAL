import type { Dispatch, SetStateAction } from 'react';
import { PAI_ELEMENTS } from '../../types/pai';
import type { ElementPai } from '../../types/pai';

interface LkpdIdentityFieldsProps {
  editorUsesElements: boolean;
  formElement: ElementPai;
  formGrade: '7' | '8' | '9';
  formKdCode: string;
  formMinutes: string;
  formSemester: 'Ganjil' | 'Genap';
  formSubject: string;
  setFormElement: Dispatch<SetStateAction<ElementPai>>;
  setFormGrade: Dispatch<SetStateAction<'7' | '8' | '9'>>;
  setFormKdCode: Dispatch<SetStateAction<string>>;
  setFormMinutes: Dispatch<SetStateAction<string>>;
  setFormSemester: Dispatch<SetStateAction<'Ganjil' | 'Genap'>>;
  setFormSubject: Dispatch<SetStateAction<string>>;
  subjects: string[];
}

export function LkpdIdentityFields({
  editorUsesElements,
  formElement,
  formGrade,
  formKdCode,
  formMinutes,
  formSemester,
  formSubject,
  setFormElement,
  setFormGrade,
  setFormKdCode,
  setFormMinutes,
  setFormSemester,
  setFormSubject,
  subjects,
}: LkpdIdentityFieldsProps) {
  return (
    <div className="grid sm:grid-cols-4 gap-3">
      <div className="sm:col-span-2">
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Mata Pelajaran *
        </label>
        <select
          value={formSubject}
          onChange={(e) => setFormSubject(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          {subjects.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Kelas *</label>
        <select
          value={formGrade}
          onChange={(e) => setFormGrade(e.target.value as '7' | '8' | '9')}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="7">Kelas VII (7)</option>
          <option value="8">Kelas VIII (8)</option>
          <option value="9">Kelas IX (9)</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Semester *</label>
        <select
          value={formSemester}
          onChange={(e) => setFormSemester(e.target.value as 'Ganjil' | 'Genap')}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="Ganjil">Ganjil</option>
          <option value="Genap">Genap</option>
        </select>
      </div>

      {editorUsesElements && (
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Elemen PAI
          </label>
          <select
            value={formElement === 'Umum' ? "Al-Qur'an dan Hadis" : formElement}
            onChange={(e) => setFormElement(e.target.value as ElementPai)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            {PAI_ELEMENTS.map((el) => (
              <option key={el} value={el}>
                {el}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Kode KD</label>
        <input
          type="text"
          maxLength={30}
          value={formKdCode}
          onChange={(e) => setFormKdCode(e.target.value)}
          placeholder="3.1 / 4.1"
          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Waktu (Menit) *
        </label>
        <input
          type="number"
          min={10}
          max={240}
          required
          value={formMinutes}
          onChange={(e) => setFormMinutes(e.target.value)}
          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
        />
      </div>
    </div>
  );
}
