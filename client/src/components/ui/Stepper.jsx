import { Check } from 'lucide-react';

/**
 * Vertical progress stepper for the contribution pipeline.
 * steps: [{ label, meta, state: 'done' | 'current' | 'todo' }]
 */
export default function Stepper({ steps }) {
  return (
    <ol className="relative ml-1 space-y-5 border-l border-ink/15 pl-6">
      {steps.map((s, i) => (
        <li key={i} className="relative">
          <span
            className={`absolute -left-[29px] grid h-[15px] w-[15px] place-items-center rounded-full border ${
              s.state === 'done'
                ? 'border-emerald-800 bg-emerald-800 text-white'
                : s.state === 'current'
                  ? 'border-accent-600 bg-paper'
                  : 'border-ink/20 bg-paper'
            }`}
          >
            {s.state === 'done' && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
            {s.state === 'current' && <span className="h-[5px] w-[5px] rounded-full bg-accent-600" />}
          </span>
          <p className={`font-mono text-[11px] font-medium uppercase tracking-[0.14em] ${s.state === 'todo' ? 'text-ink/35' : 'text-ink'}`}>
            {s.label}
          </p>
          {s.meta && <p className="mt-1 font-sans text-xs text-ink/50">{s.meta}</p>}
        </li>
      ))}
    </ol>
  );
}
