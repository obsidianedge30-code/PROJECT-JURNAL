import type { Dispatch, SetStateAction, RefObject, ChangeEvent } from 'react';
import { FileText, KeyRound, Loader2, Pencil, Save, Trash2, Upload } from 'lucide-react';
import type { ExamAnswerKey, ExamAnswerKeyItem } from '../../types/pai';

interface AnswerKeyPanelProps {
  activeKeyFileName: string;
  activeKeyId: string;
  activeKeyItems: ExamAnswerKeyItem[];
  activeSubject: string;
  answerKey: string;
  deletingKeyId: string | null;
  examAnswerKeys: ExamAnswerKey[];
  handleDeleteActiveAnswerKey: () => void;
  handleManualKeyTextChange: (nextText: string) => void;
  handleSaveManualAnswerKey: () => void;
  handleSelectSavedKeyId: (nextId: string) => void;
  handleUploadAnswerKey: (e: ChangeEvent<HTMLInputElement>) => void;
  keyFileInputRef: RefObject<HTMLInputElement | null>;
  savingKey: boolean;
  setShowKeyEditor: Dispatch<SetStateAction<boolean>>;
  showKeyEditor: boolean;
  subjectKeys: ExamAnswerKey[];
  uploadingKey: boolean;
}

export function AnswerKeyPanel({
  activeKeyFileName,
  activeKeyId,
  activeKeyItems,
  activeSubject,
  answerKey,
  deletingKeyId,
  examAnswerKeys,
  handleDeleteActiveAnswerKey,
  handleManualKeyTextChange,
  handleSaveManualAnswerKey,
  handleSelectSavedKeyId,
  handleUploadAnswerKey,
  keyFileInputRef,
  savingKey,
  setShowKeyEditor,
  showKeyEditor,
  subjectKeys,
  uploadingKey,
}: AnswerKeyPanelProps) {
  return (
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
  );
}
