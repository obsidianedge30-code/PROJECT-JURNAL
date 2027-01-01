import type { ModulAjar, TeacherProfile, Textbook } from '../../types/pai';

interface ModulPreviewInfoSectionProps {
  activeBook: Textbook | undefined;
  activeModul: ModulAjar;
  profile: TeacherProfile | null;
}

export function ModulPreviewInfoSection({
  activeBook,
  activeModul,
  profile,
}: ModulPreviewInfoSectionProps) {
  return (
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
  );
}
