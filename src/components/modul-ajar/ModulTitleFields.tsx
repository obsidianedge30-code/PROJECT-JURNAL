import type { Dispatch, SetStateAction } from 'react';
import { PAI_ELEMENTS, subjectUsesPaiElements } from '../../types/pai';
import type { ElementPai } from '../../types/pai';

interface ModulTitleFieldsProps {
  formElement: ElementPai;
  formJp: string;
  formKdCode: string;
  formMeetings: string;
  formModuleTitle: string;
  formSubject: string;
  formTopicTitle: string;
  setFormElement: Dispatch<SetStateAction<ElementPai>>;
  setFormJp: Dispatch<SetStateAction<string>>;
  setFormKdCode: Dispatch<SetStateAction<string>>;
  setFormMeetings: Dispatch<SetStateAction<string>>;
  setFormModuleTitle: Dispatch<SetStateAction<string>>;
  setFormTopicTitle: Dispatch<SetStateAction<string>>;
}

export function ModulTitleFields({
  formElement,
  formJp,
  formKdCode,
  formMeetings,
  formModuleTitle,
  formSubject,
  formTopicTitle,
  setFormElement,
  setFormJp,
  setFormKdCode,
  setFormMeetings,
  setFormModuleTitle,
  setFormTopicTitle,
}: ModulTitleFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Kode Bab</label>
          <input
            type="text"
            value={formKdCode}
            onChange={(e) => setFormKdCode(e.target.value)}
            placeholder="Bab 1"
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">Judul Materi Pokok *</label>
          <input
            type="text"
            required
            value={formTopicTitle}
            onChange={(e) => setFormTopicTitle(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">JP / Pertemuan</label>
          <div className="flex gap-1.5">
            <input
              type="number"
              min={1}
              max={60}
              value={formJp}
              onChange={(e) => setFormJp(e.target.value)}
              title="Total JP"
              className="w-1/2 px-2 py-2 text-xs border border-slate-300 rounded-lg font-mono"
            />
            <input
              type="number"
              min={1}
              max={30}
              value={formMeetings}
              onChange={(e) => setFormMeetings(e.target.value)}
              title="Jumlah Pertemuan"
              className="w-1/2 px-2 py-2 text-xs border border-slate-300 rounded-lg font-mono"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Judul Modul Ajar</label>
          <input
            type="text"
            value={formModuleTitle}
            onChange={(e) => setFormModuleTitle(e.target.value)}
            placeholder="Modul Ajar Bab 1: ..."
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
        {subjectUsesPaiElements(formSubject) && (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Elemen PAI</label>
            <select
              value={formElement}
              onChange={(e) => setFormElement(e.target.value as ElementPai)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {PAI_ELEMENTS.map((el) => (
                <option key={el} value={el}>{el}</option>
              ))}
            </select>
          </div>
        )}
      </div>
    </>
  );
}
