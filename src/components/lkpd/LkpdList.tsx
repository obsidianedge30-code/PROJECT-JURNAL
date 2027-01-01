import { Clock } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import type { LkpdWorksheet, Textbook } from '../../types/pai';

interface LkpdListProps {
  activeLkpd: LkpdWorksheet | null;
  filteredLkpds: LkpdWorksheet[];
  setSelectedId: Dispatch<SetStateAction<string>>;
  subjects: string[];
  textbookById: Map<string, Textbook>;
}

export function LkpdList({
  activeLkpd,
  filteredLkpds,
  setSelectedId,
  subjects,
  textbookById,
}: LkpdListProps) {
  return (
    <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden no-print">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">Daftar LKPD Tersedia</span>
        <span className="text-[11px] font-mono text-slate-500 tabular-nums">
          {filteredLkpds.length} bab
        </span>
      </div>
      <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
        {filteredLkpds.map((item) => {
          const theme = getSubjectTheme(item.subject, subjects);
          const isActive = activeLkpd?.id === item.id;
          const sourceBook = item.bookId ? textbookById.get(item.bookId) : undefined;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`w-full text-left p-4 transition-colors space-y-1.5 ${
                isActive ? theme.activeListRow : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className={`inline-flex items-center gap-1.5 font-semibold ${theme.subTextAccent}`}>
                  <span
                    className={`w-2 h-2 rounded-xs shrink-0 ${theme.swatchBg}`}
                    aria-hidden="true"
                  />
                  <span className="truncate max-w-[190px]">{item.subject}</span>
                </span>
                <span className="font-mono text-slate-500 shrink-0 tabular-nums">
                  Kls {item.gradeLevel} · {item.semester}
                </span>
              </div>

              <p className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                {item.lkpdTitle}
              </p>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                {item.kdCode && <span className="font-mono text-slate-700">{item.kdCode}</span>}
                {item.kdCode && <span>·</span>}
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3 h-3" />
                  {item.estimatedMinutes} mnt
                </span>
                {sourceBook && (
                  <>
                    <span>·</span>
                    <span className="truncate max-w-[140px]">{sourceBook.title}</span>
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
