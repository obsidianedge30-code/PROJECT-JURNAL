import type { RefObject, ChangeEvent } from 'react';
import { Camera, FileCheck2, FileText, Loader2, Upload } from 'lucide-react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { ExamAnswerKeyItem } from '../../types/pai';

interface SheetUploadPanelProps {
  activeKeyItems: ExamAnswerKeyItem[];
  fileInputRef: RefObject<HTMLInputElement | null>;
  handleScanExamPhoto: () => void;
  handleSelectPhoto: (e: ChangeEvent<HTMLInputElement>) => void;
  hasLoadedSheet: boolean;
  loadingSheetFile: boolean;
  photoPreviewUrl: string;
  scanning: boolean;
  sheetFileKind: 'image' | 'pdf' | 'document';
  sheetFileName: string;
  sheetFileSize: number;
  sheetPageCount: number;
  subjectTheme: SubjectTheme;
}

export function SheetUploadPanel({
  activeKeyItems,
  fileInputRef,
  handleScanExamPhoto,
  handleSelectPhoto,
  hasLoadedSheet,
  loadingSheetFile,
  photoPreviewUrl,
  scanning,
  sheetFileKind,
  sheetFileName,
  sheetFileSize,
  sheetPageCount,
  subjectTheme,
}: SheetUploadPanelProps) {
  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.heic,.heif,.avif,.jfif,.bmp,.tif,.tiff,.pdf,.docx,.xlsx,.xlsm,.pptx,.txt,.csv,.html"
        onChange={handleSelectPhoto}
        className="hidden"
      />

      {loadingSheetFile ? (
        <div className="w-full border-2 border-dashed border-emerald-300 bg-emerald-50/40 rounded-xl p-6 text-center">
          <Loader2 className="w-7 h-7 text-emerald-700 animate-spin mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">
            Menyiapkan &amp; mengonversi file lembar jawaban...
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Mendukung foto HEIC iPhone, JPG/PNG/WEBP, PDF, maupun dokumen lainnya
          </p>
        </div>
      ) : !hasLoadedSheet ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50/70 hover:bg-emerald-50/40 rounded-xl p-6 text-center transition-colors"
        >
          <Camera className="w-8 h-8 text-emerald-700 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">
            Pilih Foto atau File Lembar Jawaban Siswa
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Semua foto (JPG, PNG, HEIC, WEBP, TIFF, BMP, AVIF) serta PDF, Word, Excel
          </p>
        </button>
      ) : photoPreviewUrl ? (
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
          <img
            src={photoPreviewUrl}
            alt="Pratinjau lembar ulangan"
            className="w-full max-h-64 object-contain bg-slate-100"
          />
          <div className="px-3 py-2 bg-white border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-slate-600">
              {sheetFileName || 'Lembar ulangan siap'}
              {sheetPageCount > 1 ? ` · ${sheetPageCount} halaman` : ''}
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Ganti File</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {sheetFileName || 'File lembar jawaban siap'}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {sheetFileKind === 'pdf'
                  ? `Dokumen PDF${sheetPageCount ? ` · ${sheetPageCount} halaman` : ''}`
                  : sheetFileKind === 'document'
                    ? 'Dokumen Jawaban Siap Dibaca'
                    : 'Foto Siap Diperiksa Server'}
                {sheetFileSize > 0 ? ` · ${Math.max(1, Math.round(sheetFileSize / 1024))} KB` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Ganti File</span>
          </button>
        </div>
      )}

      <button
        type="button"
        disabled={!hasLoadedSheet || loadingSheetFile || scanning}
        onClick={handleScanExamPhoto}
        className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold disabled:opacity-50 rounded-xl transition-colors ${subjectTheme.solidButton}`}
      >
        {scanning ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Membaca &amp; Mencocokkan Jawaban...</span>
          </>
        ) : (
          <>
            <FileCheck2 className="w-4 h-4" />
            <span>
              {activeKeyItems.length > 0
                ? `Periksa Lembar dengan Kunci (${activeKeyItems.length} Soal)`
                : 'Periksa Lembar Ulangan Sekarang'}
            </span>
          </>
        )}
      </button>
    </div>
  );
}
