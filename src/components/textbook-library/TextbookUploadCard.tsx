import { Loader2, Upload } from 'lucide-react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';

interface TextbookUploadCardProps {
  handleUploadBookFile: (file: File) => void;
  isDragActive: boolean;
  setIsDragActive: Dispatch<SetStateAction<boolean>>;
  setUploadGrade: Dispatch<SetStateAction<'auto' | '7' | '8' | '9'>>;
  setUploadSubject: Dispatch<SetStateAction<string>>;
  subjects: string[];
  uploadGrade: 'auto' | '7' | '8' | '9';
  uploadInputRef: RefObject<HTMLInputElement | null>;
  uploadStage: string;
  uploadSubject: string;
  uploadTheme: SubjectTheme;
  uploading: boolean;
}

export function TextbookUploadCard({
  handleUploadBookFile,
  isDragActive,
  setIsDragActive,
  setUploadGrade,
  setUploadSubject,
  subjects,
  uploadGrade,
  uploadInputRef,
  uploadStage,
  uploadSubject,
  uploadTheme,
  uploading,
}: TextbookUploadCardProps) {
  return (
    <section className={`bg-white border rounded-xl p-5 sm:p-6 space-y-5 ${uploadTheme.borderTint}`}>
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 flex-1">
          <label className="block text-xs font-semibold text-slate-700">
            1. Pilih Mata Pelajaran Buku / Bahan Ajar
          </label>
          <div className="flex flex-wrap gap-2">
            {subjects.map((subj) => {
              const theme = getSubjectTheme(subj, subjects);
              const active = uploadSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  disabled={uploading}
                  onClick={() => setUploadSubject(subj)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-60 ${
                    active ? theme.activeSegment : theme.inactiveSegment
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-xs shrink-0 ${active ? 'bg-white' : theme.swatchBg}`}
                    aria-hidden="true"
                  />
                  <span>{subj}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="w-full lg:w-56">
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            2. Jenjang Kelas Buku
          </label>
          <select
            value={uploadGrade}
            disabled={uploading}
            onChange={(e) => setUploadGrade(e.target.value as 'auto' | '7' | '8' | '9')}
            className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800 disabled:opacity-60"
          >
            <option value="auto">Deteksi Otomatis dari File</option>
            <option value="7">Kelas VII (7)</option>
            <option value="8">Kelas VIII (8)</option>
            <option value="9">Kelas IX (9)</option>
          </select>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!uploading) setIsDragActive(true);
        }}
        onDragLeave={() => setIsDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragActive(false);
          if (uploading) return;
          const file = e.dataTransfer.files?.[0];
          if (file) void handleUploadBookFile(file);
        }}
        className={`border-2 border-dashed rounded-xl p-6 sm:p-8 text-center transition-colors ${
          isDragActive
            ? `${uploadTheme.borderTint} ${uploadTheme.surfaceTint}`
            : 'border-slate-300 bg-slate-50/50 hover:bg-slate-50'
        }`}
      >
        {uploading ? (
          <div className="space-y-3 py-2">
            <Loader2 className={`w-8 h-8 animate-spin mx-auto ${uploadTheme.subTextAccent}`} />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                Sedang Membaca Dokumen Secara Cermat...
              </p>
              <p className="text-xs text-slate-600 max-w-lg mx-auto">{uploadStage}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center mx-auto">
              <Upload className={`w-5 h-5 ${uploadTheme.subTextAccent}`} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                Seret &amp; lepas file Buku atau Bahan Ajar di sini, atau pilih dari perangkat
              </p>
              <p className="text-xs text-slate-500 max-w-xl mx-auto">
                Mendukung PDF (termasuk PDF hasil scan), Foto/Gambar (PNG/JPG/WEBP), Word (.docx), PowerPoint (.pptx), Excel (.xlsx), HTML, CSV, maupun TXT hingga 45 MB.
              </p>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors ${uploadTheme.solidButton}`}
              >
                <Upload className="w-4 h-4" />
                <span>Unggah &amp; Baca File Ajar</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
