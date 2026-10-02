import { Loader2 } from 'lucide-react';

export function Spinner({ className = 'h-5 w-5' }) {
  return <Loader2 className={`animate-spin text-accent-600 ${className}`} />;
}

export function LoadingState({ label = 'Loading…', className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 py-16 text-mauve/70 ${className}`}>
      <Spinner className="h-7 w-7" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded bg-lavender/40 ${className}`} />;
}

export function ErrorState({ error, onRetry, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-100 bg-red-50/60 px-6 py-12 text-center ${className}`}>
      <p className="font-display text-lg font-bold text-red-700">Something went wrong</p>
      <p className="max-w-md text-sm text-red-600">{error?.message || 'Please try again.'}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-1 rounded bg-red-600 px-5 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-red-700"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-lavender bg-white px-6 py-14 text-center ${className}`}>
      {Icon && (
        <div className="grid h-12 w-12 place-items-center rounded-full bg-accent-50 text-accent-500">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <p className="font-display text-lg font-bold text-ink">{title}</p>
      {text && <p className="max-w-sm text-sm text-mauve">{text}</p>}
      {action}
    </div>
  );
}
