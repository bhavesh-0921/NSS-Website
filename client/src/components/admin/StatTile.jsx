/**
 * Compact stat tile for admin dashboards.
 */
export default function StatTile({ icon: Icon, label, value, tone = 'orange', hint, to }) {
  const tones = {
    orange: 'bg-accent-50 text-accent-600',
    ink: 'bg-ink-50 text-ink',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-500',
    violet: 'bg-violet-50 text-violet-600',
  };
  const Wrap = to ? 'a' : 'div';
  return (
    <Wrap href={to} className="card flex items-center gap-4 p-5 transition hover:shadow-pop">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
        {Icon && <Icon className="h-5 w-5" strokeWidth={1.9} />}
      </span>
      <div className="min-w-0">
        <p className="font-display text-2xl font-bold leading-none text-ink">{value}</p>
        <p className="mt-1.5 truncate text-[11px] font-semibold uppercase tracking-wide text-mauve/70">{label}</p>
        {hint && <p className="mt-0.5 text-[11px] text-mauve/70">{hint}</p>}
      </div>
    </Wrap>
  );
}
