import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import Button from '../ui/Button';

const AUTOPLAY_MS = 8000;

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
 * Motion: the Ken Burns zoom and the autoplay timer both stand down when the
 * visitor has asked for reduced motion.
 */
export default function HeroCarousel() {
  const site = useSite();
  const slides = site.heroSlides?.length
    ? site.heroSlides
    : [{ image: '/images/hero-welcome.jpg', kicker: site.name, title: site.tagline }];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [loaded, setLoaded] = useState({});
  const touchStartX = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduceMotion(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  const go = useCallback(
    (dir) => setIndex((i) => (i + dir + slides.length) % slides.length),
    [slides.length]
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
            className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${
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
        {/* keyed so every slide change re-runs the entrance animation */}
        <div key={index}>
          <p className="eyebrow flex items-center gap-3 text-paper/75">
            <span aria-hidden="true" className="inline-block h-[7px] w-[7px] bg-accent-600" />
            {slide.kicker}
          </p>
          <h1 className="mt-6 max-w-[16ch] font-display text-[clamp(2.25rem,5.4vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.02em] text-white">
            {slide.title}
          </h1>
          {slide.description && (
            <p className="mt-6 max-w-lg text-base leading-relaxed text-paper/85 sm:text-lg">
              {slide.description}
            </p>
          )}
          {(slide.primary || slide.secondary) && (
            <div className="mt-9 flex flex-wrap items-center gap-3">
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

        <div className="mt-14 flex items-end justify-between gap-6 border-t border-white/15 pt-6">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-paper/60">
            {String(index + 1).padStart(2, '0')}
            <span className="mx-2 text-paper/35">/</span>
            {String(slides.length).padStart(2, '0')}
          </p>
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2">
              {slides.map((s, i) => (
                <button
                  key={`${s.image}-dot-${i}`}
                  onClick={() => setIndex(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  aria-current={i === index}
                  className={`h-[3px] w-9 transition-colors ${
                    i === index ? 'bg-accent-600' : 'bg-white/25 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => go(-1)}
                aria-label="Previous slide"
                className="grid h-10 w-10 place-items-center rounded border border-white/30 text-white transition-colors hover:border-white hover:bg-white hover:text-indigo"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => go(1)}
                aria-label="Next slide"
                className="grid h-10 w-10 place-items-center rounded border border-white/30 text-white transition-colors hover:border-white hover:bg-white hover:text-indigo"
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