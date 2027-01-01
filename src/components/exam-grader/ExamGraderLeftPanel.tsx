import type { ChangeEvent, Dispatch, RefObject, SetStateAction } from 'react';
import {
  Camera,
  FileCheck2,
  FileText,
  KeyRound,
  Loader2,
  Pencil,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type {
  ClassRoom,
  ExamAnswerKey,
  ExamAnswerKeyItem,
  ExamScoringMode,
} from '../../types/pai';

interface ExamGraderLeftPanelProps {
  activeKeyFileName: string;
  activeKeyId: string;
  activeKeyItems: ExamAnswerKeyItem[];
  activeSubject: string;
  answerKey: string;
  classId: string;
  classes: ClassRoom[];
  date: string;
  deletingKeyId: string | null;
  examAnswerKeys: ExamAnswerKey[];
  examTitle: string;
  fileInputRef: RefObject<HTMLInputElement | null>;
  handleDeleteActiveAnswerKey: () => void;
  handleManualKeyTextChange: (nextText: string) => void;
  handleSaveManualAnswerKey: () => void;
  handleScanExamPhoto: () => void;
  handleSelectPhoto: (e: ChangeEvent<HTMLInputElement>) => void;
  handleSelectSavedKeyId: (nextId: string) => void;
  handleUploadAnswerKey: (e: ChangeEvent<HTMLInputElement>) => void;
  hasLoadedSheet: boolean;
  keyFileInputRef: RefObject<HTMLInputElement | null>;
  kkmInput: string;
  loadingSheetFile: boolean;
  onSelectClass: (classId: string) => void;
  photoPreviewUrl: string;
  pointsInput: string;
  questionCountHintInput: string;
  savingKey: boolean;
  scanning: boolean;
  scoringMode: ExamScoringMode;
  setClassId: Dispatch<SetStateAction<string>>;
  setDate: Dispatch<SetStateAction<string>>;
  setExamTitle: Dispatch<SetStateAction<string>>;
  setKkmInput: Dispatch<SetStateAction<string>>;
  setPointsInput: Dispatch<SetStateAction<string>>;
  setQuestionCountHintInput: Dispatch<SetStateAction<string>>;
  setScoringMode: Dispatch<SetStateAction<ExamScoringMode>>;
  setShowKeyEditor: Dispatch<SetStateAction<boolean>>;
  setStudentId: Dispatch<SetStateAction<string>>;
  sheetFileKind: 'image' | 'pdf' | 'document';
  sheetFileName: string;
  sheetFileSize: number;
  sheetPageCount: number;
  showKeyEditor: boolean;
  subjectKeys: ExamAnswerKey[];
  subjectTheme: SubjectTheme;
  uploadingKey: boolean;
}

export function ExamGraderLeftPanel({
  activeKeyFileName,
  activeKeyId,
  activeKeyItems,
  activeSubject,
  answerKey,
  classId,
  classes,
  date,
  deletingKeyId,
  examAnswerKeys,
  examTitle,
  fileInputRef,
  handleDeleteActiveAnswerKey,
  handleManualKeyTextChange,
  handleSaveManualAnswerKey,
  handleScanExamPhoto,
  handleSelectPhoto,
  handleSelectSavedKeyId,
  handleUploadAnswerKey,
  hasLoadedSheet,
  keyFileInputRef,
  kkmInput,
  loadingSheetFile,
  onSelectClass,
  photoPreviewUrl,
  pointsInput,
  questionCountHintInput,
  savingKey,
  scanning,
  scoringMode,
  setClassId,
  setDate,
  setExamTitle,
  setKkmInput,
  setPointsInput,
  setQuestionCountHintInput,
  setScoringMode,
  setShowKeyEditor,
  setStudentId,
  sheetFileKind,
  sheetFileName,
  sheetFileSize,
  sheetPageCount,
  showKeyEditor,
  subjectKeys,
  subjectTheme,
  uploadingKey,
}: ExamGraderLeftPanelProps) {
  return (
    <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="border-b border-slate-100 pb-3">
        <h3 className="text-sm font-bold text-slate-900">1. Aturan Nilai, Kunci Master &amp; Foto</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Unggah kunci jawaban &amp; atur KKM satu kali, lalu periksa lembar tiap siswa secara berurutan.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">Judul Ulangan *</label>
          <input
            type="text"
            maxLength={140}
            value={examTitle}
            onChange={(e) => setExamTitle(e.target.value)}
            placeholder="Mis. Ulangan Harian Bab 1"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Kelas (Opsional)</label>
          <select
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setStudentId('');
              if (e.target.value) onSelectClass(e.target.value);
            }}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">-- Pilih Kelas --</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      {/* KKM & Mode Hitung */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">Batas KKM</label>
            <input
              type="number"
              min={0}
              max={100}
              value={kkmInput}
              onChange={(e) => setKkmInput(e.target.value)}
              className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Jumlah Soal <span className="font-normal text-slate-500">(Opsional)</span>
            </label>
            <input
              type="number"
              min={1}
              max={200}
              value={questionCountHintInput}
              onChange={(e) => setQuestionCountHintInput(e.target.value)}
              placeholder="Otomatis dari kunci/foto"
              className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1.5">
            Cara Hitung Nilai
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setScoringMode('per_question')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors ${
                scoringMode === 'per_question'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              Nilai per 1 Soal Benar
            </button>
            <button
              type="button"
              onClick={() => setScoringMode('auto_100')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors ${
                scoringMode === 'auto_100'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              Otomatis Skala 100
            </button>
          </div>
        </div>

        {scoringMode === 'per_question' ? (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Poin per 1 Soal Benar (Maksimal total nilai 100)
            </label>
            <input
              type="number"
              min={0.5}
              max={100}
              step="0.5"
              value={pointsInput}
              onChange={(e) => setPointsInput(e.target.value)}
              className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
            />
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              Contoh: jika 10 soal dan poin per soal = 10, benar 8 soal bernilai 80.
            </p>
          </div>
        ) : (
          <p className="text-[11px] text-slate-600">
            Nilai dihitung otomatis: (Jumlah Benar ÷ Total Soal) × 100.
          </p>
        )}
      </div>

      {/* KUNCI JAWABAN MASTER (OTOMATIS DIBAWA) */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
        <input
          ref={keyFileInputRef}
          type="file"
          accept="image/*,.heic,.heif,.avif,.jfif,.bmp,.tif,.tiff,.pdf,.docx,.xlsx,.xlsm,.pptx,.txt,.csv,.html"
          onChange={handleUploadAnswerKey}
          className="hidden"
        />

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-emerald-700 shrink-0" />
              <h4 className="text-xs font-bold text-slate-900">
                Kunci Jawaban Master
              </h4>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Otomatis dibawa &amp; dicocokkan ke setiap lembar siswa.
            </p>
          </div>

          <button
            type="button"
            disabled={uploadingKey}
            onClick={() => keyFileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-50 rounded-lg shrink-0"
          >
            {uploadingKey ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Membaca...</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah Kunci</span>
              </>
            )}
          </button>
        </div>

        {examAnswerKeys.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              value={activeKeyId}
              onChange={(e) => handleSelectSavedKeyId(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="">-- Tanpa Kunci Tersimpan (Manual / Bebas) --</option>
              {subjectKeys.length > 0 && (
                <optgroup label={activeSubject}>
                  {subjectKeys.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.title} ({k.items?.length || k.totalQuestions} soal)
                    </option>
                  ))}
                </optgroup>
              )}
              {examAnswerKeys.some((k) => k.subject !== activeSubject) && (
                <optgroup label="Mata Pelajaran Lainnya">
                  {examAnswerKeys
                    .filter((k) => k.subject !== activeSubject)
                    .map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.title} · {k.subject} ({k.items?.length || k.totalQuestions} soal)
                      </option>
                    ))}
                </optgroup>
              )}
            </select>
            {activeKeyId && (
              <button
                type="button"
                disabled={deletingKeyId === activeKeyId}
                onClick={handleDeleteActiveAnswerKey}
                aria-label="Hapus kunci jawaban terpilih"
                className="p-1.5 text-slate-400 hover:text-rose-600 border border-slate-200 bg-white rounded-lg disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {activeKeyItems.length > 0 ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 tabular-nums">
              <span>
                <strong className="text-emerald-800">{activeKeyItems.length} nomor aktif</strong>
                {activeKeyFileName ? ` · ${activeKeyFileName}` : ''}
                {activeKeyId ? ' · Tersimpan otomatis' : ' · Belum disimpan ke daftar'}
              </span>
              <button
                type="button"
                onClick={() => setShowKeyEditor((v) => !v)}
                className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800"
              >
                <Pencil className="w-3 h-3" />
                <span>{showKeyEditor ? 'Tutup Editor' : 'Edit Manual'}</span>
              </button>
            </div>

            <div className="max-h-28 overflow-y-auto bg-white border border-slate-200 rounded-lg p-2 grid grid-cols-4 sm:grid-cols-5 gap-1.5">
              {activeKeyItems.map((it) => (
                <div
                  key={it.number}
                  className="px-2 py-1 bg-slate-50 border border-slate-200/80 rounded-md text-[11px] font-mono tabular-nums truncate"
                  title={`No. ${it.number}: ${it.answer}`}
                >
                  <span className="text-slate-400 mr-1">{it.number}.</span>
                  <span className="font-bold text-slate-900">{it.answer}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span>Foto (JPG/PNG/HEIC/TIFF), PDF, Word, Excel, atau teks.</span>
            </span>
            <button
              type="button"
              onClick={() => setShowKeyEditor((v) => !v)}
              className="font-semibold text-emerald-700 hover:text-emerald-800"
            >
              {showKeyEditor ? 'Tutup Input Manual' : 'Tulis Manual'}
            </button>
          </div>
        )}

        {(showKeyEditor || (!activeKeyId && answerKey.trim().length > 0)) && (
          <div className="space-y-2 pt-1 border-t border-slate-200/70">
            <textarea
              rows={3}
              maxLength={4000}
              value={answerKey}
              onChange={(e) => handleManualKeyTextChange(e.target.value)}
              placeholder="Contoh: 1. A  2. C  3. B  4. D  5. A (atau satu nomor per baris)"
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={savingKey || !answerKey.trim()}
                onClick={handleSaveManualAnswerKey}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingKey ? 'Menyimpan...' : 'Simpan Kunci Master'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Area Upload Foto / File Lembar Jawaban Siswa */}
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
    </section>

  );
}
