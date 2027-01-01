import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';

export interface ChecklistItem {
  step: string;
  title: string;
  desc: string;
  done: boolean;
  actionLabel: string;
  onAction: () => void;
}

interface SetupGuidePanelProps {
  checklist: ChecklistItem[];
  completedCount: number;
}

export function SetupGuidePanel({
  checklist,
  completedCount,
}: SetupGuidePanelProps) {
  return (
    <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Panduan Langkah Awal Guru PAI
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Progres kesiapan administrasi: {completedCount} dari 5 langkah selesai
          </p>
        </div>
        <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
          {Math.round((completedCount / 5) * 100)}%
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {checklist.map((item) => (
          <div key={item.step} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              {item.done ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {item.step}.
                  </span>
                  <span>{item.title}</span>
                  <span className="text-xs font-normal text-slate-400">·</span>
                  <span className={`text-xs font-medium ${item.done ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {item.done ? 'Selesai' : 'Belum diisi'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={item.onAction}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>{item.actionLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
