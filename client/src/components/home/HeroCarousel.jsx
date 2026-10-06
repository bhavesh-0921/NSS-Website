import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import Button from '../ui/Button';

const AUTOPLAY_MS = 8000;
/** How far an off-stage slide parks from centre, as % of the frame width. */
const DRIFT = 9;

/**
 * Full-bleed hero. The photograph fills the whole frame and the copy sits ON
 * it, inside an indigo gradient that dissolves toward the open side.
 *
 * The previous build split this into a white copy panel beside a photo column.
 * That hard vertical edge read as two unrelated layouts stitched together — the
 * seam was the problem, not the colours. One continuous surface removes it, and
 * white type on the indigo frame stays readable over any photograph.
 *
 * Every slide shares this one treatment. There is deliberately no per-slide
 * panel, which is what made some slides look like a different website.
 *
 * Motion — what this component previously got wrong: slides crossfaded in
 * place, so switching felt like a projector click. Every change now has a
 * direction. The outgoing frame drifts backwards, the incoming one parks
 * ahead of centre until called, then settles forward into place; the copy
 * follows in a stagger (rule → kicker → headline → description → buttons);
 * a hairline above the footer fills while autoplay runs, so the pause before
 * the next slide is legible instead of mysterious. Transforms, stagger and
 * the timer all stand down for prefers-reduced-motion.
 */
export default function HeroCarousel() {
  const site = useSite();
  const slides = site.heroSlides?.length
    ? site.heroSlides
    : [{ image: '/images/hero-welcome.jpg', kicker: site.name, title: site.tagline }];
  const [index, setIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [loaded, setLoaded] = useState({});
  const touchStartX = useRef(null);
  const indexRef = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduceMotion(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  // One place records a move, so the index, the direction of travel and the
  // frame that just left can never disagree — dots, arrows and autoplay all
  // come through here.
  const moveTo = useCallback(
    (next) => {
      const current = indexRef.current;
      if (next === current) return;
      const len = slides.length;
      const wrapsForward = current === len - 1 && next === 0;
      const wrapsBack = current === 0 && next === len - 1;
      const forward = next > current;
      setDir(wrapsForward || (!wrapsBack && forward) ? 1 : -1);
      setPrevIndex(current);
      indexRef.current = next;
      setIndex(next);
    },
    [slides.length]
  );

  const go = useCallback(
    (d) => moveTo((indexRef.current + d + slides.length) % slides.length),
    [moveTo, slides.length]
  );

  useEffect(() => {
    if (paused || reduceMotion || slides.length < 2) return undefined;
    const t = setInterval(() => go(1), AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [paused, reduceMotion, go, slides.length]);

  // warm every frame up front so a crossfade never lands on a blank surface
  useEffect(() => {
    slides.forEach((s) => {
      const img = new Image();
      img.src = s.image;
    });
  }, [slides]);

  const slide = slides[index];
  const markLoaded = (src) => setLoaded((m) => (m[src] ? m : { ...m, [src]: true }));

  /**
   * Where each frame sits. The active one is centred; the frame that just
   * left drifts opposite the direction of travel; everything else waits
   * ahead of centre at a slight overscale, ready to be called in.
   */
  const offsetFor = (i) => {
    if (i === index || reduceMotion) return 'translate3d(0,0,0) scale(1)';
    if (i === prevIndex) return `translate3d(${-dir * DRIFT}%,0,0) scale(1.04)`;
    return `translate3d(${dir * DRIFT}%,0,0) scale(1.08)`;
  };

  return (
    <section
      className="relative isolate w-full overflow-hidden bg-indigo-950 text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(dx) > 48) go(dx < 0 ? 1 : -1);
        touchStartX.current = null;
      }}
      aria-roledescription="carousel"
      aria-label="NSS MMMUT highlights"
    >
      {/* photograph — the entire frame, crossfading between slides */}
      <div className="absolute inset-0">
        {slides.map((s, i) => (
          <div
            key={`${s.image}-${i}`}
            style={{ transform: offsetFor(i) }}
            className={`absolute inset-0 transition-[opacity,transform] duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              i === index ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
            aria-hidden={i !== index}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
          >
            <img
              src={s.image}
              alt=""
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : 'auto'}
              decoding="async"
              onLoad={() => markLoaded(s.image)}
              className={`h-full w-full object-cover transition-opacity duration-700 ${
                loaded[s.image] ? 'opacity-100' : 'opacity-0'
              } ${i === index && !reduceMotion ? 'animate-kenburns' : ''}`}
            />
          </div>
        ))}
        {/* The indigo frame. Two gradients on one surface: a deep wash rising
            from the bottom-left where the copy sits, and a soft top wash that
            keeps the kicker and headline legible. Both fade to fully
            transparent, so the photograph keeps its own contrast on the open
            side and nothing terminates in a visible edge. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-indigo-950 via-indigo-950/55 to-indigo-950/10 lg:bg-gradient-to-br lg:from-indigo-950 lg:via-indigo-950/40 lg:to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-indigo-950/75 via-indigo-950/10 to-transparent"
        />
      </div>

      {/* copy — layered ON the photograph, never beside it, so no vertical seam */}
      <div className="relative z-10 flex min-h-[560px] flex-col justify-between p-6 pb-9 sm:min-h-[620px] sm:p-10 lg:min-h-[660px] lg:p-16">
        {/* keyed so every slide change re-runs the staggered entrance */}
        <div key={index}>
          <p className="eyebrow flex items-center gap-3 text-paper/75">
            <span aria-hidden="true" className="block h-px w-9 origin-left animate-hero-rule bg-accent-500" />
            {slide.kicker}
          </p>
          <h1
            className="mt-6 max-w-[16ch] font-display text-[clamp(2.25rem,5.4vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.02em] text-white animate-slide-copy"
            style={{ animationDelay: '80ms' }}
          >
            {slide.title}
          </h1>
          {slide.description && (
            <p
              className="mt-6 max-w-lg text-base leading-relaxed text-paper/85 sm:text-lg animate-slide-copy"
              style={{ animationDelay: '170ms' }}
            >
              {slide.description}
            </p>
          )}
          {(slide.primary || slide.secondary) && (
            <div
              className="mt-9 flex flex-wrap items-center gap-3 animate-slide-copy"
              style={{ animationDelay: '260ms' }}
            >
              {slide.primary && (
                <Button to={slide.primary.to} variant="invert" size="lg">
                  {slide.primary.label}
                </Button>
              )}
              {slide.secondary && (
                <Button to={slide.secondary.to} variant="outline-light" size="lg">
                  {slide.secondary.label}
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="relative mt-14 flex items-end justify-between gap-6 border-t border-white/15 pt-6">
          {/* the autoplay clock, made visible: one hairline that fills for as
              long as this slide holds, then hands over to the next */}
          {!reduceMotion && slides.length > 1 && (
            <span
              key={`progress-${index}-${paused ? 'held' : 'running'}`}
              aria-hidden="true"
              className="absolute -top-px left-0 h-px w-full origin-left animate-hero-progress bg-accent-500"
              style={{
                animationDuration: `${AUTOPLAY_MS}ms`,
                animationPlayState: paused ? 'paused' : 'running',
              }}
            />
          )}
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-paper/60">
            <span key={`count-${index}`} className="inline-block animate-slide-copy">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className="mx-2 text-paper/35">/</span>
            {String(slides.length).padStart(2, '0')}
          </p>
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2">
              {slides.map((s, i) => (
                <button
                  key={`${s.image}-dot-${i}`}
                  onClick={() => moveTo(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  aria-current={i === index}
                  className={`h-[3px] transition-all duration-500 ease-out ${
                    i === index ? 'w-10 bg-accent-500' : 'w-4 bg-white/25 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => go(-1)}
                aria-label="Previous slide"
                className="grid h-10 w-10 place-items-center rounded border border-white/25 bg-white/[0.06] text-white backdrop-blur-[2px] transition-all duration-200 hover:border-white hover:bg-white hover:text-indigo focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => go(1)}
                aria-label="Next slide"
                className="grid h-10 w-10 place-items-center rounded border border-white/25 bg-white/[0.06] text-white backdrop-blur-[2px] transition-all duration-200 hover:border-white hover:bg-white hover:text-indigo focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}