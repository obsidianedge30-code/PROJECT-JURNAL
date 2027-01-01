import type { Dispatch, SetStateAction } from 'react';
import { Download, Loader2, Pencil, Printer, RefreshCw, Trash2 } from 'lucide-react';
import { downloadSingleModulAsWord } from '../../lib/modulExport';
import type { SubjectTheme } from '../../lib/subjectTheme';
import type { ModulAjar, TeacherProfile, Textbook } from '../../types/pai';

interface ModulAjarPreviewProps {
  activeBook: Textbook | undefined;
  activeModul: ModulAjar;
  activeTheme: SubjectTheme;
  confirmDeleteId: string | null;
  deletingId: string | null;
  handleDelete: (modulId: string) => void;
  handleRegenerateActive: () => void;
  openEditModal: (m: ModulAjar) => void;
  profile: TeacherProfile | null;
  regenerating: boolean;
  setConfirmDeleteId: Dispatch<SetStateAction<string | null>>;
}

export function ModulAjarPreview({
  activeBook,
  activeModul,
  activeTheme,
  confirmDeleteId,
  deletingId,
  handleDelete,
  handleRegenerateActive,
  openEditModal,
  profile,
  regenerating,
  setConfirmDeleteId,
}: ModulAjarPreviewProps) {
  return (
    <div className="lg:col-span-8 space-y-4">
      {/* Action Toolbar (Hidden in print) */}
      <div className="print:hidden bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadSingleModulAsWord(activeModul, profile, activeBook)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Word (.doc)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / PDF</span>
          </button>
          <button
            type="button"
            onClick={() => openEditModal(activeModul)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            disabled={regenerating}
            onClick={() => void handleRegenerateActive()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors disabled:opacity-50"
          >
            {regenerating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>{regenerating ? 'Menyusun Ulang...' : 'Susun Ulang AI'}</span>
          </button>
        </div>

        {confirmDeleteId === activeModul.id ? (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled={deletingId === activeModul.id}
              onClick={() => void handleDelete(activeModul.id)}
              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg disabled:opacity-50"
            >
              {deletingId === activeModul.id ? 'Menghapus...' : 'Hapus Permanen'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteId(null)}
              className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900"
            >
              Batal
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDeleteId(activeModul.id)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-500 hover:text-rose-600 border border-slate-200 rounded-lg"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus</span>
          </button>
        )}
      </div>

      {/* Official Printable Modul Ajar Sheet */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 print:border-0 print:p-0 print:rounded-none">
        {/* Document Header */}
        <header className="text-center border-b-2 border-slate-900 pb-4 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Perangkat Pembelajaran Kurikulum Merdeka
          </p>
          <h3 className="text-lg sm:text-xl font-bold text-slate-900">
            {activeModul.moduleTitle}
          </h3>
          <p className={`text-xs font-semibold ${activeTheme.subTextAccent}`}>
            {activeModul.subject} · {activeModul.phase} · Semester {activeModul.semester}
          </p>
          <p className="text-xs text-slate-500">
            {profile?.schoolName || 'SMP Negeri / Swasta'} · Tahun Ajaran{' '}
            {profile?.academicYear || '2026/2027'}
          </p>
        </header>

        {/* A. Informasi Umum */}
        <section className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 bg-slate-100 px-3 py-2 rounded-lg">
            A. Informasi Umum
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs border border-slate-200 rounded-lg p-4">
            <div>
              <span className="text-slate-500">Nama Penyusun: </span>
              <span className="font-semibold text-slate-900">
                {profile?.name || 'Guru PAI SMP'}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Alokasi Waktu: </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {activeModul.allocationJp} JP ({activeModul.meetingCount} Pertemuan)
              </span>
            </div>
            <div>
              <span className="text-slate-500">Bab / Topik: </span>
              <span className="font-semibold text-slate-900">
                {activeModul.kdCode ? `${activeModul.kdCode} — ` : ''}
                {activeModul.topicTitle}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Sumber Buku: </span>
              <span className="font-semibold text-slate-900">
                {activeBook ? activeBook.title : 'Buku Paket Kurikulum Merdeka'}
                {activeModul.pageRange ? ` (${activeModul.pageRange})` : ''}
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <div>
              <p className="font-bold text-slate-900">1. Kompetensi Awal</p>
              <p className="whitespace-pre-line text-slate-700 mt-0.5">
                {activeModul.kompetensiAwal}
              </p>
            </div>
            <div>
              <p className="font-bold text-slate-900">
                2. Profil Pelajar Pancasila &amp; Rahmatan lil ‘Alamin
              </p>
              <p className="whitespace-pre-line text-slate-700 mt-0.5">
                {activeModul.profilPelajar}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="font-bold text-slate-900">3. Sarana dan Prasarana</p>
                <p className="whitespace-pre-line text-slate-700 mt-0.5">
                  {activeModul.saranaPrasarana}
                </p>
              </div>
              <div className="space-y-3">
                <div>
                  <p className="font-bold text-slate-900">4. Target Peserta Didik</p>
                  <p className="whitespace-pre-line text-slate-700 mt-0.5">
                    {activeModul.targetPesertaDidik}
                  </p>
                </div>
                <div>
                  <p className="font-bold text-slate-900">5. Model Pembelajaran</p>
                  <p className="whitespace-pre-line text-slate-700 mt-0.5">
                    {activeModul.modelPembelajaran}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* B. Komponen Inti */}
        <section className="space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 bg-slate-100 px-3 py-2 rounded-lg">
            B. Komponen Inti
          </h4>
          <div className="space-y-3 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <div>
              <p className="font-bold text-slate-900">
                1. Capaian Pembelajaran / Kompetensi Dasar
              </p>
              <p className="whitespace-pre-line text-slate-700 mt-0.5">
                {activeModul.capaianPembelajaran}
              </p>
            </div>
            <div>
              <p className="font-bold text-slate-900">2. Tujuan Pembelajaran</p>
              <p className="whitespace-pre-line text-slate-700 mt-0.5">
                {activeModul.tujuanPembelajaran}
              </p>
            </div>
            <div>
              <p className="font-bold text-slate-900">3. Pemahaman Bermakna</p>
              <p className="whitespace-pre-line text-slate-700 mt-0.5">
                {activeModul.pemahamanBermakna}
              </p>
            </div>
            <div>
              <p className="font-bold text-slate-900">4. Pertanyaan Pemantik</p>
              <p className="whitespace-pre-line text-slate-700 mt-0.5">
                {activeModul.pertanyaanPemantik}
              </p>
            </div>
            <div>
              <p className="font-bold text-slate-900 mb-1.5">
                5. Kegiatan Pembelajaran ({activeModul.meetingCount} Pertemuan)
              </p>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 whitespace-pre-line text-xs sm:text-sm text-slate-800 leading-relaxed">
                {activeModul.kegiatanPembelajaran}
              </div>
            </div>
            <div>
              <p className="font-bold text-slate-900">6. Asesmen</p>
              <p className="whitespace-pre-line text-slate-700 mt-0.5">
                {activeModul.asesmen}
              </p>
            </div>
            <div>
              <p className="font-bold text-slate-900">7. Pengayaan dan Remedial</p>
              <p className="whitespace-pre-line text-slate-700 mt-0.5">
                {activeModul.pengayaanRemedial}
              </p>
            </div>
            <div>
              <p className="font-bold text-slate-900">
                8. Refleksi Guru dan Peserta Didik
              </p>
              <p className="whitespace-pre-line text-slate-700 mt-0.5">
                {activeModul.refleksi}
              </p>
            </div>
          </div>
        </section>

        {/* C. Lampiran */}
        <section className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 bg-slate-100 px-3 py-2 rounded-lg">
            C. Lampiran
          </h4>
          <div className="space-y-3 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <div>
              <p className="font-bold text-slate-900">
                1. Bahan Bacaan Guru dan Peserta Didik
              </p>
              <p className="whitespace-pre-line text-slate-700 mt-0.5">
                {activeModul.bahanBacaan}
              </p>
            </div>
            <div>
              <p className="font-bold text-slate-900">2. Glosarium</p>
              <p className="whitespace-pre-line text-slate-700 mt-0.5">
                {activeModul.glosarium}
              </p>
            </div>
            <div>
              <p className="font-bold text-slate-900">3. Daftar Pustaka</p>
              <p className="whitespace-pre-line text-slate-700 mt-0.5">
                {activeModul.daftarPustaka}
              </p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
