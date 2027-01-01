import type { Dispatch, SetStateAction } from 'react';
import type { ParsedPreviewState } from './kaldikHelpers';

interface KaldikPreviewProps {
  handleSaveParsedPreview: () => void;
  preview: ParsedPreviewState;
  replaceExistingOnSave: boolean;
  savingBulk: boolean;
  setPreview: Dispatch<SetStateAction<ParsedPreviewState | null>>;
  setReplaceExistingOnSave: Dispatch<SetStateAction<boolean>>;
}

import { KaldikPreviewHeader } from './KaldikPreviewHeader';
import { KaldikPreviewTable } from './KaldikPreviewTable';

export function KaldikPreviewEditor({
  handleSaveParsedPreview,
  preview,
  replaceExistingOnSave,
  savingBulk,
  setPreview,
  setReplaceExistingOnSave,
}: KaldikPreviewProps) {
  return (
    <section className="bg-white border border-indigo-200 rounded-xl p-6 space-y-5 no-print">
      <KaldikPreviewHeader
        handleSaveParsedPreview={handleSaveParsedPreview}
        preview={preview}
        savingBulk={savingBulk}
        setPreview={setPreview}
      />

      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={replaceExistingOnSave}
          onChange={(e) => setReplaceExistingOnSave(e.target.checked)}
          className="rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
        />
        <span>
          Ganti data Kaldik lama pada tahun ajaran <strong className="font-mono">{preview.academicYear}</strong> (hapus centang jika ingin menggabungkan dengan data yang sudah ada)
        </span>
      </label>

      <KaldikPreviewTable
        preview={preview}
        setPreview={setPreview}
      />
    </section>
  );
}
