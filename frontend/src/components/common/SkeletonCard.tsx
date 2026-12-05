export function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <div className="saas-card animate-pulse rounded-2xl p-5">
      <div className="h-4 w-1/3 rounded bg-slate-200" />
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="h-3 rounded bg-slate-100"
            style={{ width: `${92 - idx * 12}%` }}
          />
        ))}
      </div>
    </div>
  );
}
