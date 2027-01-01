import type { Dispatch, SetStateAction } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { KALDIK_CATEGORIES } from '../../types/pai';
import type { ParsedPreviewState } from './kaldikHelpers';
import type { KaldikCategory } from '../../types/pai';

interface KaldikPreviewProps {
  handleSaveParsedPreview: () => void;
  preview: ParsedPreviewState;
  replaceExistingOnSave: boolean;
  savingBulk: boolean;
  setPreview: Dispatch<SetStateAction<ParsedPreviewState | null>>;
  setReplaceExistingOnSave: Dispatch<SetStateAction<boolean>>;
}

export function KaldikPreviewEditor({
  handleSaveParsedPreview,
  preview,
  replaceExistingOnSave,
  savingBulk,
  setPreview,
  setReplaceExistingOnSave,
}: KaldikPreviewProps) {
  return (
    <section className="bg-white border border-indigo-200 rounded-xl p-6 space-y-5 no-print">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-800">
            <span>HASIL PEMBACAAN KALDIK</span>
            <span className="text-slate-300">·</span>
            <span className="tabular-nums">{preview.events.length} agenda ditemukan</span>
          </div>
          <h3 className="text-base font-bold text-slate-900">{preview.sourceTitle}</h3>
          {preview.summary && (
            <p className="text-xs text-slate-600 leading-relaxed">{preview.summary}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Tahun Ajaran Target
            </label>
            <input
              type="text"
              maxLength={20}
              value={preview.academicYear}
              onChange={(e) =>
                setPreview((prev) =>
                  prev ? { ...prev, academicYear: e.target.value } : null
                )
              }
              className="w-28 px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="button"
            onClick={() => setPreview(null)}
            className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={savingBulk || preview.events.length === 0}
            onClick={handleSaveParsedPreview}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            <span>{savingBulk ? 'Menyimpan...' : 'Terapkan ke Kalender Pendidikan'}</span>
          </button>
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={replaceExistingOnSave}
          onChange={(e) => setReplaceExistingOnSave(e.target.checked)}
          className="rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
        />
        <span>
          Ganti data Kaldik lama pada tahun ajaran <strong className="font-mono">{preview.academicYear}</strong> (hapus centang jika ingin menggabungkan dengan data yang sudah ada)
        </span>
      </label>

      <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-96 overflow-y-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
            <tr>
              <th className="py-2.5 px-3 font-semibold text-slate-700 w-32">Mulai</th>
              <th className="py-2.5 px-3 font-semibold text-slate-700 w-32">Selesai</th>
              <th className="py-2.5 px-3 font-semibold text-slate-700 min-w-[200px]">Nama Kegiatan / Agenda</th>
              <th className="py-2.5 px-3 font-semibold text-slate-700 w-40">Kategori</th>
              <th className="py-2.5 px-3 font-semibold text-slate-700 w-24">Semester</th>
              <th className="py-2.5 px-3 font-semibold text-slate-700 min-w-[160px]">Keterangan</th>
              <th className="py-2.5 px-2 text-right font-semibold text-slate-700 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {preview.events.map((ev) => (
              <tr key={ev.localId} className="hover:bg-slate-50/70">
                <td className="p-2">
                  <input
                    type="date"
                    value={ev.startDate}
                    onChange={(e) =>
                      setPreview((prev) =>
                        prev
                          ? {
                              ...prev,
                              events: prev.events.map((item) =>
                                item.localId === ev.localId
                                  ? { ...item, startDate: e.target.value }
                                  : item
                              ),
                            }
                          : null
                      )
                    }
                    className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded"
                  />
                </td>
                <td className="p-2">
                  <input
                    type="date"
                    value={ev.endDate}
                    onChange={(e) =>
                      setPreview((prev) =>
                        prev
                          ? {
                              ...prev,
                              events: prev.events.map((item) =>
                                item.localId === ev.localId
                                  ? { ...item, endDate: e.target.value }
                                  : item
                              ),
                            }
                          : null
                      )
                    }
                    className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded"
                  />
                </td>
                <td className="p-2">
                  <input
                    type="text"
                    maxLength={140}
                    value={ev.title}
                    onChange={(e) =>
                      setPreview((prev) =>
                        prev
                          ? {
                              ...prev,
                              events: prev.events.map((item) =>
                                item.localId === ev.localId
                                  ? { ...item, title: e.target.value }
                                  : item
                              ),
                            }
                          : null
                      )
                    }
                    className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                  />
                </td>
                <td className="p-2">
                  <select
                    value={ev.category}
                    onChange={(e) =>
                      setPreview((prev) =>
                        prev
                          ? {
                              ...prev,
                              events: prev.events.map((item) =>
                                item.localId === ev.localId
                                  ? { ...item, category: e.target.value as KaldikCategory }
                                  : item
                              ),
                            }
                          : null
                      )
                    }
                    className="w-full px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                  >
                    {KALDIK_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-2">
                  <select
                    value={ev.semester}
                    onChange={(e) =>
                      setPreview((prev) =>
                        prev
                          ? {
                              ...prev,
                              events: prev.events.map((item) =>
                                item.localId === ev.localId
                                  ? { ...item, semester: e.target.value as 'Ganjil' | 'Genap' }
                                  : item
                              ),
                            }
                          : null
                      )
                    }
                    className="w-full px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </td>
                <td className="p-2">
                  <input
                    type="text"
                    maxLength={300}
                    value={ev.notes}
                    onChange={(e) =>
                      setPreview((prev) =>
                        prev
                          ? {
                              ...prev,
                              events: prev.events.map((item) =>
                                item.localId === ev.localId
                                  ? { ...item, notes: e.target.value }
                                  : item
                              ),
                            }
                          : null
                      )
                    }
                    className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                  />
                </td>
                <td className="p-2 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      setPreview((prev) =>
                        prev
                          ? {
                              ...prev,
                              events: prev.events.filter((item) => item.localId !== ev.localId),
                            }
                          : null
                      )
                    }
                    aria-label="Hapus baris pratinjau"
                    className="p-1 text-slate-400 hover:text-rose-600 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
