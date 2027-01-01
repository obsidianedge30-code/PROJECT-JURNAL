import { ClipboardList, FileText, Loader2, Pencil, Trash2 } from 'lucide-react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import { subjectUsesPaiElements } from '../../types/pai';
import type { CurriculumItem } from '../../types/pai';
import type { LkpdWorksheet } from '../../types/pai';

interface CurriculumTableViewProps {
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

export function CurriculumTableView({
  deletingId,
  filteredItems,
  findLinkedLkpd,
  generatingLkpdId,
  handleDelete,
  handleOpenOrGenerateLkpd,
  onUseInJournal,
  openEditForm,
  subjects,
}: CurriculumTableViewProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold w-10">No</th>
              <th className="py-3 px-4 font-semibold min-w-[160px]">Mapel &amp; Kelas</th>
              <th className="py-3 px-4 font-semibold min-w-[190px]">Materi Pokok</th>
              <th className="py-3 px-4 font-semibold min-w-[230px]">Kompetensi Dasar (KD)</th>
              <th className="py-3 px-4 font-semibold min-w-[260px]">Indikator Pencapaian Kompetensi (IPK)</th>
              <th className="py-3 px-3 font-semibold text-center w-16">JP</th>
              <th className="py-3 px-4 text-right font-semibold no-print w-28">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredItems.map((item, idx) => {
              const itemSubject = item.subject || subjects[0];
              const theme = getSubjectTheme(itemSubject, subjects);
              return (
                <tr key={item.id} className="align-top hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-mono text-xs text-slate-400 tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-3 px-4 space-y-1">
                    <p className={`inline-flex items-center gap-1.5 text-xs font-semibold ${theme.subTextAccent}`}>
                      <span className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`} aria-hidden="true" />
                      <span>{itemSubject}</span>
                    </p>
                    <p className="text-xs text-slate-600">
                      Kelas {item.gradeLevel} · {item.semester}
                    </p>
                    {subjectUsesPaiElements(itemSubject) && item.elementPai !== 'Umum' && (
                      <p className="text-[11px] text-slate-500">{item.elementPai}</p>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-900 text-xs sm:text-sm">
                      {item.topicTitle}
                    </p>
                    {item.pageRange && (
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {item.pageRange}
                      </p>
                    )}
                    {item.subMaterials && (
                      <p className="text-xs text-slate-500 whitespace-pre-line mt-1">
                        {item.subMaterials}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                    {item.kdCode && (
                      <span className="font-mono font-semibold text-slate-900 block mb-1">
                        [{item.kdCode}]
                      </span>
                    )}
                    {item.competencyBasic}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                    {item.indicators}
                  </td>
                  <td className="py-3 px-3 text-center font-mono text-xs text-slate-700 tabular-nums">
                    {item.allocationJp}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap no-print">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={generatingLkpdId === item.id}
                        onClick={() => void handleOpenOrGenerateLkpd(item)}
                        title={findLinkedLkpd(item) ? 'Buka LKPD' : 'Buat LKPD otomatis'}
                        className="p-1.5 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded disabled:opacity-50"
                      >
                        {generatingLkpdId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ClipboardList className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUseInJournal(item)}
                        title="Pakai di Absensi & Jurnal"
                        className={`p-1.5 rounded ${theme.softButton}`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        aria-label="Ubah"
                        className="p-1.5 text-slate-400 hover:text-slate-800 rounded"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleDelete(item.id)}
                        aria-label="Hapus"
                        className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
