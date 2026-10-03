import { Link } from 'react-router-dom';

/**
 * Brand button system. Primary = NSS indigo, CTA = signal orange.
 * Squared corners, uppercase mono labels, wide tracking.
 */
const VARIANTS = {
  primary: 'btn-sweep bg-indigo text-white hover:bg-indigo-700 border border-indigo hover:border-indigo-700',
  cta: 'btn-sweep bg-accent text-white hover:bg-accent-600 border border-accent hover:border-accent-600',
  outline: 'bg-transparent text-indigo border border-indigo/30 hover:border-indigo hover:bg-indigo hover:text-white',
  /**
   * The frame is indigo on every slide, always. The old split panel put a hard
   * vertical edge between the white copy block and the photograph, which read as
   * two different layouts stitched together. Now the photo is full-bleed and the
   * copy sits on an indigo gradient that dissolves into it.
   */
  'invert': 'bg-white text-indigo border border-white hover:bg-indigo hover:text-white',
  'outline-light': 'bg-transparent text-white border border-white/40 hover:bg-white hover:text-indigo',
  ghost: 'bg-transparent text-indigo border border-transparent hover:border-indigo/25',
  subtle: 'bg-indigo-50 text-indigo-700 border border-indigo-100 hover:bg-indigo-100',
  danger: 'bg-transparent text-red-800 border border-red-800/30 hover:bg-red-800 hover:text-white',
};

const SIZES = {
  sm: 'px-4 py-2 text-[10px] gap-2',
  md: 'px-5 py-3 text-[11px] gap-2.5',
  lg: 'px-7 py-4 text-[11px] gap-2.5',
};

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
    'inline-flex items-center justify-center rounded font-mono font-medium uppercase tracking-[0.18em] transition-all outline-none focus-visible:ring-2 focus-visible:ring-indigo/50 focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:cursor-not-allowed disabled:opacity-40 active:translate-y-px',
    VARIANTS[variant] || VARIANTS.primary,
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
