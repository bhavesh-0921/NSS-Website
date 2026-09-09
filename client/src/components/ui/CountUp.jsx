import { useEffect, useRef, useState } from 'react';
import useInView from '../../hooks/useInView';

const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -9 * t));

/**
 * Counts a number up from 0 once it scrolls into view.
 * `format` receives the animated value and returns display text.
 */
export default function CountUp({ value, format, duration = 1800, className = '' }) {
  const [ref, inView] = useInView({ threshold: 0.4 });
  const [display, setDisplay] = useState(() => format(0));
  const raf = useRef(null);

  useEffect(() => {
    if (!inView || value === null || value === undefined) return undefined;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      setDisplay(format(Math.round(easeOutExpo(t) * value)));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [inView, value]);

  if (value === null || value === undefined) return <span className={className}>—</span>;
  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}
