/**
 * Mono label chip used for statuses and small tags. Squared, hairline border.
 */
const TONES = {
  orange: 'border-accent-600/30 bg-accent-50 text-accent-700',
  amber: 'border-amber-700/25 bg-amber-50 text-amber-800',
  navy: 'border-ink/20 bg-ink-50 text-ink',
  green: 'border-emerald-800/20 bg-emerald-50 text-emerald-800',
  light: 'border-white/30 bg-black/30 text-white/90 backdrop-blur-sm',
  slate: 'border-ink/15 bg-transparent text-ink/50',
};

export default function Badge({ tone = 'orange', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-[2px] border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.16em] ${
        TONES[tone] || TONES.orange
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function Eyebrow({ className = '', children }) {
  return (
    <p className={`eyebrow flex items-center gap-3 ${className}`}>
      <span aria-hidden="true" className="inline-block h-[7px] w-[7px] bg-accent-600" />
      {children}
    </p>
  );
}
