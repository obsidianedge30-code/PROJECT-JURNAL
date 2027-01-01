import type { Dispatch, SetStateAction } from 'react';
import { Trash2 } from 'lucide-react';
import { KALDIK_CATEGORIES } from '../../types/pai';
import type { KaldikCategory } from '../../types/pai';
import type { ParsedPreviewState } from './kaldikHelpers';

interface KaldikPreviewTableProps {
  preview: ParsedPreviewState;
  setPreview: Dispatch<SetStateAction<ParsedPreviewState | null>>;
}

export function KaldikPreviewTable({
  preview,
  setPreview,
}: KaldikPreviewTableProps) {
  return (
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
  );
}
