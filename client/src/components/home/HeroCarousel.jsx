import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import Button from '../ui/Button';

const AUTOPLAY_MS = 8000;

/**
 * Split hero: a copy panel (kicker, headline, CTAs, slide index) beside a
 * full-height photograph running a slow Ken Burns zoom-out.
 *
 * The copy panel uses ONE treatment for every slide, resolved once from
 * `site.heroTheme` — a clean white panel with indigo type, so the opening a
 * visitor meets is light and airier rather than a heavy dark block. A single
 * global setting (Admin → Site Content → Panel style) themes the whole
 * carousel; it is deliberately NOT per-slide, because a per-slide panel is
 * what made one slide look like it belonged to a different website.
 *
 * Only the photograph and the copy crossfade between slides, so the frame
 * around them never jumps.
 *
 * Motion: both the Ken Burns zoom and the autoplay timer stand down when the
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

  // warm every frame up front so a crossfade never lands on a blank panel
  useEffect(() => {
    slides.forEach((s) => {
      const img = new Image();
      img.src = s.image;
    });
  }, [slides]);

  const slide = slides[index];
  const light = (site.heroTheme || 'light') !== 'dark';
  const markLoaded = (src) => setLoaded((m) => (m[src] ? m : { ...m, [src]: true }));

  return (
    <section
      className={`grid w-full overflow-hidden border-b transition-colors duration-700 lg:grid-cols-2 ${
        light ? 'border-ink/10 bg-white' : 'border-transparent bg-indigo'
      }`}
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
      {/* copy panel */}
      <div
        className={`order-2 flex flex-col justify-between p-6 pb-9 sm:p-10 lg:order-1 lg:p-14 ${
          light ? '' : 'text-paper'
        }`}
      >
        {/* keyed so every slide change reads as a beat, never a hard swap */}
        <div key={index} className="animate-slide-copy">
          <p
            className={`flex items-center gap-3 font-mono text-[10px] font-medium uppercase tracking-[0.35em] sm:text-[11px] ${
              light ? 'text-mauve' : 'text-lavender'
            }`}
          >
            <span aria-hidden="true" className="inline-block h-[7px] w-[7px] rounded-full bg-accent" />
            {slide.kicker}
          </p>
          <h1
            className={`mt-5 font-display text-[2.15rem] font-bold leading-[1.06] tracking-[-0.01em] sm:text-[3rem] lg:text-[3.3rem] ${
              light ? 'text-indigo' : 'text-paper'
            }`}
          >
            {slide.title}
          </h1>
          {slide.description && (
            <p className={`mt-5 max-w-md text-[15px] leading-relaxed ${light ? 'text-mauve' : 'text-lavender'}`}>
              {slide.description}
            </p>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {slide.primary && (
              <Button to={slide.primary.to} variant="cta" size="lg">
                {slide.primary.label}
              </Button>
            )}
            {slide.secondary && slide.secondary.to && (
              <Button to={slide.secondary.to} variant={light ? 'outline' : 'outline-light'} size="lg">
                {slide.secondary.label}
              </Button>
            )}
          </div>
        </div>

        {/* slide index + controls */}
        <div
          className={`mt-10 flex items-center justify-between gap-4 border-t pt-5 ${
            light ? 'border-ink/10' : 'border-paper/15'
          }`}
        >
          <p className={`font-mono text-[11px] tracking-[0.3em] tnum ${light ? 'text-ink/45' : 'text-paper/50'}`}>
            {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </p>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose slide">
              {slides.map((s, i) => (
                <button
                  key={`${s.image}-${i}`}
                  onClick={() => setIndex(i)}
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Slide ${i + 1}`}
                  className="grid h-6 place-items-center px-0.5"
                >
                  <span
                    className={`block h-[2px] w-7 transition-colors sm:w-9 ${
                      i === index
                        ? 'bg-accent'
                        : light
                          ? 'bg-ink/20 hover:bg-ink/45'
                          : 'bg-paper/25 hover:bg-paper/60'
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => go(-1)}
                aria-label="Previous slide"
                className={`grid h-10 w-10 place-items-center rounded border transition-colors ${
                  light
                    ? 'border-ink/20 text-indigo hover:border-indigo hover:bg-indigo hover:text-white'
                    : 'border-paper/30 text-paper hover:border-paper hover:bg-paper hover:text-indigo'
                }`}
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => go(1)}
                aria-label="Next slide"
                className={`grid h-10 w-10 place-items-center rounded border transition-colors ${
                  light
                    ? 'border-ink/20 text-indigo hover:border-indigo hover:bg-indigo hover:text-white'
                    : 'border-paper/30 text-paper hover:border-paper hover:bg-paper hover:text-indigo'
                }`}
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* photograph panel — Ken Burns zoom-out on the active slide */}
      <div
        className={`relative order-1 aspect-[4/3] overflow-hidden sm:aspect-[16/10] lg:order-2 lg:aspect-auto lg:h-full lg:min-h-[560px] ${
          light ? 'bg-indigo-50' : 'bg-indigo-900'
        }`}
      >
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
        {/* the scrim only bridges the gap where the photograph meets the copy
            panel, so the photograph keeps its own contrast instead of being
            washed into one flat block */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 transition-opacity duration-700 ${
            light
              ? 'bg-gradient-to-t from-ink-900/20 via-transparent to-transparent lg:bg-gradient-to-r lg:from-white/30 lg:via-transparent lg:to-transparent'
              : 'bg-gradient-to-t from-indigo-900/45 via-transparent to-transparent lg:bg-gradient-to-r lg:from-indigo lg:via-indigo/10 lg:to-transparent'
          }`}
        />
      </div>
    </section>
  );
}
