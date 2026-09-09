import { Eyebrow } from './Badge';

/**
 * Section header: mono eyebrow + display title. `accent` renders as a
 * flame-colored emphasis (no italics — Bricolage Grotesque has none).
 */
export default function SectionHeading({ eyebrow, title, accent, align = 'left', children, dark = false }) {
  const alignCls = align === 'center' ? 'items-center text-center' : 'items-start text-left';
  return (
    <div className={`flex flex-col gap-4 ${alignCls} ${dark ? 'text-paper' : ''}`}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2
        className={`font-display text-3xl font-semibold leading-[1.1] sm:text-4xl lg:text-[2.75rem] ${
          dark ? 'text-paper' : ''
        }`}
      >
        {title} {accent && <span className="text-accent">{accent}</span>}
      </h2>
      {children}
    </div>
  );
}
