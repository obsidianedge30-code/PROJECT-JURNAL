import type { Dispatch, SetStateAction } from 'react';
import { getSubjectTheme } from '../../lib/subjectTheme';
import type { ModulAjar, Textbook } from '../../types/pai';

interface ModulChapterListProps {
  activeModul: ModulAjar | null;
  filteredModuls: ModulAjar[];
  setSelectedId: Dispatch<SetStateAction<string>>;
  subjects: string[];
  textbookById: Map<string, Textbook>;
}

export function ModulChapterList({
  activeModul,
  filteredModuls,
  setSelectedId,
  subjects,
  textbookById,
}: ModulChapterListProps) {
  return (
    <aside className="print:hidden lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">
          Daftar Bab &amp; Modul ({filteredModuls.length})
        </span>
      </div>
      <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
        {filteredModuls.map((mod) => {
          const isSelected = activeModul?.id === mod.id;
          const theme = getSubjectTheme(mod.subject, subjects);
          const book = mod.bookId ? textbookById.get(mod.bookId) : undefined;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => setSelectedId(mod.id)}
              className={`w-full text-left px-4 py-3 transition-colors ${
                isSelected ? `${theme.surfaceTint}` : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className={`font-semibold truncate ${theme.subTextAccent}`}>
                  {mod.kdCode || `Kelas ${mod.gradeLevel}`} · Sem {mod.semester}
                </span>
                <span className="font-mono tabular-nums shrink-0">
                  {mod.allocationJp} JP
                </span>
              </div>
              <p
                className={`text-xs font-bold mt-1 line-clamp-2 ${
                  isSelected ? 'text-slate-950' : 'text-slate-800'
                }`}
              >
                {mod.moduleTitle}
              </p>
              <p className="text-[11px] text-slate-500 mt-1 truncate">
                {book ? `Buku: ${book.title}` : mod.subject}
              </p>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
