

export function LkpdIdentityBox() {
  return (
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
  );
}
