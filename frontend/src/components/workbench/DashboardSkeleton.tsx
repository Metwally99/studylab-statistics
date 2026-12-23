"use client";

export function DashboardSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading analysis">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-28 rounded-xl border border-slate-400/20 bg-[#0B1222]/80 p-4"
          >
            <div className="h-3 w-28 rounded bg-slate-800" />
            <div className="mt-3.5 h-7 w-24 rounded bg-slate-800/90" />
            <div className="mt-3.5 h-3 w-36 rounded bg-slate-800/70" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-44 rounded-xl border border-slate-400/20 bg-[#0B1222]/80 p-5 lg:col-span-7" />
        <div className="h-44 rounded-xl border border-slate-400/20 bg-[#0B1222]/80 p-5 lg:col-span-5" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="h-80 rounded-xl border border-slate-400/20 bg-[#0B1222]/80 p-5"
          />
        ))}
      </div>
    </div>
  );
}
