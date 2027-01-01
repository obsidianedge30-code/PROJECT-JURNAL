import { Pencil, Printer, RefreshCw, Trash2 } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { SubjectTheme } from '../../lib/subjectTheme';
import { subjectUsesPaiElements } from '../../types/pai';
import type { LkpdWorksheet, TeacherProfile } from '../../types/pai';

interface LkpdSheetPreviewProps {
  activeLkpd: LkpdWorksheet;
  activeTheme: SubjectTheme;
  confirmDeleteId: string | null;
  deletingId: string | null;
  handleDelete: (id: string) => void;
  handleRegenerateActive: (item: LkpdWorksheet) => void;
  includeRubricInPrint: boolean;
  openEditModal: (item: LkpdWorksheet) => void;
  profile: TeacherProfile | null;
  regenerating: boolean;
  setConfirmDeleteId: Dispatch<SetStateAction<string | null>>;
  setIncludeRubricInPrint: Dispatch<SetStateAction<boolean>>;
}

export function LkpdSheetPreview({
  activeLkpd,
  activeTheme,
  confirmDeleteId,
  deletingId,
  handleDelete,
  handleRegenerateActive,
  includeRubricInPrint,
  openEditModal,
  profile,
  regenerating,
  setConfirmDeleteId,
  setIncludeRubricInPrint,
}: LkpdSheetPreviewProps) {
  return (
    <section className="lg:col-span-8 space-y-4">
      {/* Sheet Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includeRubricInPrint}
            onChange={(e) => setIncludeRubricInPrint(e.target.checked)}
            className="rounded border-slate-300 text-emerald-700"
          />
          <span>Sertakan Rubrik Penilaian saat cetak</span>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={regenerating}
            onClick={() => void handleRegenerateActive(activeLkpd)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            <span>{regenerating ? 'Menyusun...' : 'Susun Ulang AI'}</span>
          </button>

          <button
            type="button"
            onClick={() => openEditModal(activeLkpd)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${activeTheme.solidButton}`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / PDF</span>
          </button>

          {confirmDeleteId === activeLkpd.id ? (
            <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
              <button
                type="button"
                disabled={deletingId === activeLkpd.id}
                onClick={() => void handleDelete(activeLkpd.id)}
                className="px-2 py-0.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded disabled:opacity-50"
              >
                {deletingId === activeLkpd.id ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-1.5 py-0.5 text-xs text-slate-600 hover:text-slate-900"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeleteId(activeLkpd.id)}
              aria-label="Hapus LKPD"
              className="p-1.5 text-slate-500 hover:text-rose-600 bg-white border border-slate-300 rounded-lg"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Printable Worksheet Document */}
      <article className="bg-white border border-slate-300 rounded-xl p-6 sm:p-8 space-y-6 print:border-0 print:rounded-none print:p-0">
        {/* Kop LKPD */}
        <header className={`border-b-2 pb-4 space-y-2 ${activeTheme.borderTint}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className={`inline-flex items-center gap-1.5 font-semibold ${activeTheme.subTextAccent}`}>
              <span
                className={`w-2.5 h-2.5 rounded-xs shrink-0 ${activeTheme.swatchBg}`}
                aria-hidden="true"
              />
              <span>{activeLkpd.subject}</span>
            </span>
            <span className="font-mono text-slate-600">
              {profile?.schoolName || 'Sekolah Menengah Pertama'} · T.A.{' '}
              {profile?.academicYear || '2026/2027'}
            </span>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
              Lembar Kerja Peserta Didik (LKPD)
            </p>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
              {activeLkpd.lkpdTitle}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 pt-1">
            <span className="font-semibold text-slate-800">
              Kelas {activeLkpd.gradeLevel} · Semester {activeLkpd.semester}
            </span>
            {subjectUsesPaiElements(activeLkpd.subject) &&
              activeLkpd.elementPai !== 'Umum' && (
                <>
                  <span>·</span>
                  <span>Elemen: {activeLkpd.elementPai}</span>
                </>
              )}
            {activeLkpd.kdCode && (
              <>
                <span>·</span>
                <span className="font-mono font-semibold text-slate-800">
                  {activeLkpd.kdCode}
                </span>
              </>
            )}
            {activeLkpd.pageRange && (
              <>
                <span>·</span>
                <span className="font-mono">{activeLkpd.pageRange}</span>
              </>
            )}
            <span>·</span>
            <span className="font-mono tabular-nums">
              Alokasi Waktu: {activeLkpd.estimatedMinutes} menit
            </span>
          </div>
        </header>

        {/* Kotak Identitas Siswa */}
        <div className="border border-slate-300 rounded-lg p-4 bg-slate-50/50 print:bg-white">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-3">
            Identitas Peserta Didik
          </p>
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs text-slate-800">
            <div className="flex items-end gap-2">
              <span className="w-24 shrink-0 font-medium">Nama / Klp</span>
              <span>:</span>
              <span className="flex-1 border-b border-dotted border-slate-400 pb-0.5" />
            </div>
            <div className="flex items-end gap-2">
              <span className="w-24 shrink-0 font-medium">Kelas</span>
              <span>:</span>
              <span className="flex-1 border-b border-dotted border-slate-400 pb-0.5" />
            </div>
            <div className="flex items-end gap-2">
              <span className="w-24 shrink-0 font-medium">No. Absen</span>
              <span>:</span>
              <span className="flex-1 border-b border-dotted border-slate-400 pb-0.5" />
            </div>
            <div className="flex items-end gap-2">
              <span className="w-24 shrink-0 font-medium">Tanggal</span>
              <span>:</span>
              <span className="flex-1 border-b border-dotted border-slate-400 pb-0.5" />
            </div>
          </div>
        </div>

        {/* A. Materi Pokok, KD & IPK */}
        <div className="space-y-3 border border-slate-200 rounded-lg p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            A. Materi Pokok, Kompetensi Dasar &amp; Indikator Pencapaian Kompetensi
          </h4>
          <div className="space-y-2.5 text-xs sm:text-sm text-slate-800">
            <div>
              <span className="font-semibold text-slate-900">Materi Pokok: </span>
              <span>{activeLkpd.topicTitle}</span>
            </div>
            <div>
              <p className="font-semibold text-slate-900">
                Kompetensi Dasar (KD) {activeLkpd.kdCode ? `(${activeLkpd.kdCode})` : ''}:
              </p>
              <p className="text-slate-700 whitespace-pre-line leading-relaxed mt-0.5">
                {activeLkpd.competencyBasic}
              </p>
            </div>
            <div>
              <p className="font-semibold text-slate-900">
                Indikator Pencapaian Kompetensi (IPK):
              </p>
              <p className="text-slate-700 whitespace-pre-line leading-relaxed mt-0.5">
                {activeLkpd.indicators}
              </p>
            </div>
          </div>
        </div>

        {/* B. Tujuan Pembelajaran */}
        <div className="space-y-1.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            B. Tujuan Pembelajaran
          </h4>
          <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
            {activeLkpd.learningObjectives}
          </p>
        </div>

        {/* C. Alat, Bahan & Sumber */}
        {activeLkpd.toolsAndMaterials && (
          <div className="space-y-1.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              C. Alat, Bahan &amp; Sumber Belajar
            </h4>
            <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
              {activeLkpd.toolsAndMaterials}
            </p>
          </div>
        )}

        {/* D. Petunjuk / Langkah Kerja */}
        <div className="space-y-1.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            {activeLkpd.toolsAndMaterials ? 'D.' : 'C.'} Petunjuk &amp; Langkah Kerja
          </h4>
          <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
            {activeLkpd.workSteps}
          </p>
        </div>

        {/* E. Tugas, Aktivitas & Soal LKPD */}
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            {activeLkpd.toolsAndMaterials ? 'E.' : 'D.'} Aktivitas &amp; Pertanyaan Siswa
          </h4>
          <div className="text-xs sm:text-sm text-slate-900 whitespace-pre-line leading-relaxed bg-slate-50/60 print:bg-white border border-slate-200 rounded-lg p-4">
            {activeLkpd.activitiesAndQuestions}
          </div>
          <div className="hidden print:block border border-dashed border-slate-300 rounded-lg p-4 min-h-[140px]">
            <p className="text-[11px] font-semibold text-slate-500">
              Lembar Jawaban Siswa:
            </p>
          </div>
        </div>

        {/* F. Rubrik Penilaian (Guru) */}
        <div
          className={`space-y-2 border-t border-slate-200 pt-4 ${
            includeRubricInPrint ? '' : 'no-print'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Rubrik &amp; Pedoman Penilaian (Guru)
            </h4>
            {!includeRubricInPrint && (
              <span className="text-[11px] text-slate-400">
                Disembunyikan saat mencetak lembar siswa
              </span>
            )}
          </div>
          <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
            {activeLkpd.assessmentRubric}
          </p>
        </div>
      </article>
    </section>
  );
}
