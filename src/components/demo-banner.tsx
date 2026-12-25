import { Info } from "lucide-react";

export function DemoBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={
        compact
          ? "bg-navy-900 text-slate-100 text-[11px] px-4 py-1.5 flex items-center justify-center gap-2"
          : "bg-navy-900 text-slate-100 text-xs px-4 py-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1"
      }
    >
      <span className="inline-flex items-center gap-1.5 font-medium text-teal-300">
        <Info className="w-3.5 h-3.5" />
        DEMO INTEGRATION – NOT CONNECTED TO LIVE ABDM
      </span>
      <span className="hidden sm:inline text-slate-400">|</span>
      <span className="text-slate-200">
        Synthetic fictional records only. Does not diagnose or prescribe.
      </span>
    </div>
  );
}
