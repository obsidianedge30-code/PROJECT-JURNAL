import type { Dispatch, RefObject, SetStateAction } from 'react';
import { FileSpreadsheet, FileText, FileUp, Loader2, X } from 'lucide-react';

interface KaldikUploadProps {
  dragActive: boolean;
  feedback: string | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  handleFileSelected: (file: File | undefined) => void;
  parseError: string | null;
  parsingFile: boolean;
  parsingFileName: string;
  setDragActive: Dispatch<SetStateAction<boolean>>;
  setFeedback: Dispatch<SetStateAction<string | null>>;
}

export function KaldikUploadPanel({
  dragActive,
  feedback,
  fileInputRef,
  handleFileSelected,
  parseError,
  parsingFile,
  parsingFileName,
  setDragActive,
  setFeedback,
}: KaldikUploadProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 no-print">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Impor &amp; Baca Otomatis File Kaldik
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Mendukung PDF Kalender Pendidikan (teks maupun scan), foto/gambar (PNG/JPG/WEBP), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), HTML, CSV, maupun TXT (maks. 18 MB).
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <FileText className="w-4 h-4 text-emerald-700" />
          <FileSpreadsheet className="w-4 h-4 text-indigo-700" />
          <span>Otomatis ekstrak tanggal &amp; kategori</span>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.bmp,.docx,.xlsx,.xlsm,.pptx,.csv,.txt,.tsv,.md,.html,.htm"
        onChange={(e) => void handleFileSelected(e.target.files?.[0])}
        className="hidden"
      />

      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          if (!parsingFile) fileInputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !parsingFile) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (!parsingFile) {
            void handleFileSelected(e.dataTransfer.files?.[0]);
          }
        }}
        className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
          dragActive
            ? 'border-emerald-600 bg-emerald-50/70'
            : 'border-slate-300 bg-slate-50/60 hover:border-emerald-500 hover:bg-emerald-50/30'
        } ${parsingFile ? 'pointer-events-none opacity-80' : ''}`}
      >
        {parsingFile ? (
          <div className="space-y-2 py-2">
            <Loader2 className="w-7 h-7 text-emerald-700 animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-900">
              Sedang membaca dokumen &ldquo;{parsingFileName}&rdquo;...
            </p>
            <p className="text-xs text-slate-500">
              Sistem sedang mengenali tanggal efektif, hari libur, jadwal ujian, pembagian rapor, dan libur semester.
            </p>
          </div>
        ) : (
          <div className="space-y-2 py-1">
            <FileUp className="w-7 h-7 text-emerald-700 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">
              Klik untuk memilih file Kaldik atau seret dokumen ke kotak ini
            </p>
            <p className="text-xs text-slate-500">
              Format diterima: PDF · PNG · JPG · WEBP · DOCX · XLSX · PPTX · HTML · CSV · TXT
            </p>
          </div>
        )}
      </div>

      {parseError && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800">
          {parseError}
        </div>
      )}

      {feedback && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800 flex items-center justify-between gap-3">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Tutup pesan"
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
}
