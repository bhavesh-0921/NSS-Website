/**
 * Status tags — squared, mono, muted semantic colors.
 */
const MAP = {
  open: { label: 'Registration open', cls: 'bg-emerald-50 text-emerald-800 border-emerald-800/25' },
  'closing-soon': { label: 'Closing soon', cls: 'bg-amber-50 text-amber-800 border-amber-800/25' },
  closed: { label: 'Registration closed', cls: 'bg-ink-50 text-ink/50 border-ink/15' },
  registered: { label: 'You are registered', cls: 'bg-emerald-50 text-emerald-800 border-emerald-800/25' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-50 text-red-800 border-red-800/25' },

  pending: { label: 'Pending', cls: 'bg-amber-50 text-amber-800 border-amber-800/25' },
  verified: { label: 'Verified', cls: 'bg-emerald-50 text-emerald-800 border-emerald-800/25' },
  rejected: { label: 'Rejected', cls: 'bg-red-50 text-red-800 border-red-800/25' },
  not_scheduled: { label: 'Awaiting pickup', cls: 'bg-ink-50 text-ink/70 border-ink/15' },
  scheduled: { label: 'Pickup scheduled', cls: 'bg-ink text-paper border-ink' },
  received: { label: 'Received', cls: 'bg-ink-50 text-ink border-ink/25' },
  not_required: { label: '—', cls: 'bg-transparent text-ink/30 border-ink/10' },
  paid: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-800 border-emerald-800/25' },
  failed: { label: 'Payment failed', cls: 'bg-red-50 text-red-800 border-red-800/25' },
  present: { label: 'Present', cls: 'bg-emerald-50 text-emerald-800 border-emerald-800/25' },
  absent: { label: 'Absent', cls: 'bg-red-50 text-red-800 border-red-800/25' },

  // AAYANSH'26 donation pipeline
  submitted: { label: 'Awaiting review', cls: 'bg-amber-50 text-amber-800 border-amber-800/25' },
  allotted: { label: 'Slot allotted', cls: 'bg-indigo-50 text-indigo-700 border-indigo-700/25' },
};

export default function StatusPill({ status, label, className = '' }) {
  const cfg = MAP[status] || { label: label || status, cls: 'bg-ink-50 text-ink/60 border-ink/15' };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] ${cfg.cls} ${className}`}
    >
      {cfg.label}
    </span>
  );
}
