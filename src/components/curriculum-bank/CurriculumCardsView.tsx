import { ClipboardList, FileText, Loader2, Pencil, Trash2 } from 'lucide-react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import { subjectUsesPaiElements } from '../../types/pai';
import type { CurriculumItem } from '../../types/pai';
import type { LkpdWorksheet } from '../../types/pai';

interface CurriculumCardsViewProps {
  deletingId: string | null;
  filteredItems: CurriculumItem[];
  findLinkedLkpd: (item: CurriculumItem) => LkpdWorksheet | undefined;
  generatingLkpdId: string | null;
  handleDelete: (id: string) => void;
  handleOpenOrGenerateLkpd: (item: CurriculumItem) => void;
  onUseInJournal: (item: CurriculumItem) => void;
  openEditForm: (item: CurriculumItem) => void;
  subjects: string[];
}

export function CurriculumCardsView({
  deletingId,
  filteredItems,
  findLinkedLkpd,
  generatingLkpdId,
  handleDelete,
  handleOpenOrGenerateLkpd,
  onUseInJournal,
  openEditForm,
  subjects,
}: CurriculumCardsViewProps) {
  return (
    <div className="space-y-5">
      {filteredItems.map((item) => {
        const itemSubject = item.subject || subjects[0];
        const theme = getSubjectTheme(itemSubject, subjects);
        const ipkLines = item.indicators
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);

        return (
          <article
            key={item.id}
            className={`bg-white border rounded-xl overflow-hidden break-inside-avoid ${theme.borderTint}`}
          >
            {/* Card Top Bar */}
            <div
              className={`px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${theme.surfaceTint}`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  <span className={`inline-flex items-center gap-1.5 font-semibold ${theme.subTextAccent}`}>
                    <span
                      className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`}
                      aria-hidden="true"
                    />
                    <span>{itemSubject}</span>
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="font-semibold text-slate-800">
                    Kelas {item.gradeLevel}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-600">Semester {item.semester}</span>
                  {subjectUsesPaiElements(itemSubject) && item.elementPai !== 'Umum' && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-600">{item.elementPai}</span>
                    </>
                  )}
                  {item.kdCode && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono font-semibold text-slate-800">
                        KD {item.kdCode}
                      </span>
                    </>
                  )}
                  {item.pageRange && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-slate-600">{item.pageRange}</span>
                    </>
                  )}
                  <span className="text-slate-300">·</span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {item.allocationJp} JP
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {item.topicTitle}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                <button
                  type="button"
                  disabled={generatingLkpdId === item.id}
                  onClick={() => void handleOpenOrGenerateLkpd(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  {generatingLkpdId === item.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ClipboardList className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {generatingLkpdId === item.id
                      ? 'Menyusun...'
                      : findLinkedLkpd(item)
                        ? 'Buka LKPD'
                        : 'Buat LKPD'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onUseInJournal(item)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${theme.softButton}`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Pakai di Absensi &amp; Jurnal</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditForm(item)}
                  aria-label="Ubah perangkat materi"
                  className="p-1.5 text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => handleDelete(item.id)}
                  aria-label="Hapus perangkat materi"
                  className="p-1.5 text-slate-500 hover:text-rose-600 bg-white border border-slate-200 rounded-lg disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Separated Compartments: Materi | KD | IPK */}
            <div className="grid lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              <div className="lg:col-span-3 p-4 sm:p-5 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Materi &amp; Sub-Materi
                </p>
                <p className="text-sm font-semibold text-slate-900 leading-snug">
                  {item.topicTitle}
                </p>
                {item.subMaterials && (
                  <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed pt-1">
                    {item.subMaterials}
                  </p>
                )}
              </div>

              <div className="lg:col-span-4 p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Kompetensi Dasar (KD)
                  </p>
                  {item.kdCode && (
                    <span className="text-[11px] font-mono font-semibold text-slate-600">
                      {item.kdCode}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {item.competencyBasic}
                </p>
              </div>

              <div className="lg:col-span-5 p-4 sm:p-5 space-y-2 bg-slate-50/40">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Indikator Pencapaian Kompetensi (IPK)
                </p>
                <ul className="space-y-1.5">
                  {ipkLines.map((line, idx) => (
                    <li
                      key={idx}
                      className="text-xs sm:text-sm text-slate-800 leading-relaxed"
                    >
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
