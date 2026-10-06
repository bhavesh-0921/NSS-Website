import { Link } from 'react-router-dom';

/**
 * Button system — one family, three depths.
 *
 * The old build used a glossy diagonal light-sweep on hover, which is the
 * signature of generated UI: it animates, but says nothing. The replacement is
 * material instead of theatrical — crisp rectilinear edges (the system's
 * editorial rule), hairline borders, an inset top light so filled buttons read
 * like a machined key, and a shadow that deepens rather than a fill that
 * flips. Motion is short (180ms) and touches only colour, border and shadow.
 */
const VARIANTS = {
  primary:
    'bg-indigo text-white border border-indigo-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_2px_rgba(34,30,78,0.18)] hover:bg-indigo-600 hover:border-indigo-700 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_8px_20px_-10px_rgba(34,30,78,0.7)]',
  cta:
    'bg-accent text-white border border-accent-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_1px_2px_rgba(156,53,24,0.25)] hover:bg-accent-600 hover:border-accent-700 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_20px_-10px_rgba(156,53,24,0.75)]',
  outline:
    'bg-transparent text-indigo border border-indigo/25 hover:border-indigo/60 hover:bg-indigo-50 hover:text-indigo-700',
  /**
   * The frame is indigo on every hero slide. White key on the dark surface;
   * hover deepens the cast shadow instead of flooding a new colour.
   */
  invert:
    'bg-white text-indigo border border-white shadow-[0_1px_2px_rgba(15,15,30,0.22)] hover:bg-paper hover:shadow-[0_10px_28px_-12px_rgba(15,15,30,0.75)]',
  'outline-light':
    'bg-white/[0.04] text-white border border-white/35 backdrop-blur-[2px] hover:bg-white/15 hover:border-white/70',
  ghost:
    'bg-transparent text-indigo border border-transparent hover:bg-ink-50 hover:text-indigo-700',
  subtle:
    'bg-indigo-50 text-indigo-700 border border-indigo-100 hover:border-indigo-300 hover:bg-indigo-100',
  danger:
    'bg-transparent text-red-800 border border-red-800/30 hover:bg-red-800 hover:border-red-800 hover:text-white',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-[10px] gap-1.5',
  md: 'px-5 py-2.5 text-[11px] gap-2',
  lg: 'px-7 py-3.5 text-xs gap-2.5',
};

/** Neutral treatment for every disabled button, regardless of variant. */
const DISABLED =
  'bg-ink-50 text-ink/40 border-ink/10 shadow-none hover:bg-ink-50 hover:text-ink/40';

export default function Button({
  as,
  to,
  href,
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}) {
  const classes = [
    'group inline-flex items-center justify-center rounded border font-mono font-medium uppercase tracking-[0.16em] transition-[background-color,border-color,color,box-shadow] duration-[180ms] ease-out outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-paper active:shadow-none disabled:cursor-not-allowed disabled:pointer-events-none',
    disabled ? DISABLED : VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    className,
  ].join(' ');

  if (to) {
    const Comp = as || Link;
    return (
      <Comp to={to} className={classes} {...rest}>
        {children}
      </Comp>
    );
  }
  if (href) {
    return (
      <a href={href} className={classes} target="_blank" rel="noreferrer" {...rest}>
        {children}
      </a>
    );
  }
  return (
    <button type={type} className={classes} disabled={disabled} {...rest}>
      {children}
    </button>
  );
}
