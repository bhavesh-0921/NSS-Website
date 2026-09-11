import { useCallback, useEffect, useRef, useState } from 'react';
import { useSite } from '../../context/SiteContext';
import Button from '../ui/Button';

const AUTOPLAY_MS = 8000;

/**
 * Split hero: deep-indigo panel (kicker, headline, CTAs, slide index)
 * beside a full-height photograph that plays a slow Ken Burns zoom-out.
 * Slides come from live site content (Admin → Site Content) with the
 * bundled defaults as fallback.
 */
export default function HeroCarousel() {
  const site = useSite();
  const slides = site.heroSlides?.length ? site.heroSlides : [{ image: '/images/hero-welcome.jpg', kicker: site.name, title: site.tagline }];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);

  const go = useCallback(
    (dir) => setIndex((i) => (i + dir + slides.length) % slides.length),
    [slides.length]
  );

  useEffect(() => {
    if (paused) return undefined;
    const t = setInterval(() => go(1), AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [paused, go]);

  useEffect(() => {
    slides.forEach((s) => {
      const img = new Image();
      img.src = s.image;
    });
  }, [slides]);

  const slide = slides[index];

  return (
    <section
      className="grid min-h-[620px] w-full overflow-hidden bg-indigo lg:grid-cols-2 lg:min-h-[calc(100vh-68px)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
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
      aria-label="NSS MMMUT"
    >
      {/* copy panel */}
      <div className="relative order-2 flex flex-col justify-between p-6 pb-10 sm:p-10 lg:order-1 lg:min-h-[560px] lg:p-14">
        {/* subtle brand geometry */}
        <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border-[28px] border-indigo-600/60" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-16 -left-20 h-40 w-40 rounded-full bg-accent/10" />

        <div className="relative">
          <p className="flex items-center gap-3 font-mono text-[10px] font-medium uppercase tracking-[0.35em] text-lavender sm:text-[11px]">
            <span aria-hidden="true" className="inline-block h-[7px] w-[7px] rounded-full bg-accent" />
            {slide.kicker}
          </p>
          <h1 className="mt-6 max-w-xl font-display text-[2.5rem] font-bold leading-[1.04] text-paper sm:text-6xl">
            {slide.title}
          </h1>
          {slide.description && (
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-lavender">{slide.description}</p>
          )}
          <div className="mt-9 flex flex-wrap items-center gap-3">
            {slide.primary && (
              <Button to={slide.primary.to} variant="cta" size="lg">
                {slide.primary.label}
              </Button>
            )}
            {slide.secondary && slide.secondary.to && (
              <Button to={slide.secondary.to} variant="outline-light" size="lg">
                {slide.secondary.label}
              </Button>
            )}
          </div>
        </div>

        {/* slide index + controls */}
        <div className="relative mt-12 flex items-center justify-between border-t border-paper/15 pt-5">
          <p className="font-mono text-[11px] tracking-[0.3em] text-paper/50">
            {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </p>
          <div className="flex items-center gap-2">
            {slides.map((s, i) => (
              <button
                key={s.image}
                onClick={() => setIndex(i)}
                aria-label={`Slide ${i + 1}`}
                aria-current={i === index}
                className={`h-[2px] w-8 transition-colors ${i === index ? 'bg-accent' : 'bg-paper/25 hover:bg-paper/60'}`}
              />
            ))}
            <button
              onClick={() => go(-1)}
              aria-label="Previous slide"
              className="ml-4 grid h-10 w-10 place-items-center rounded-md border border-paper/30 font-mono text-paper transition hover:bg-paper hover:text-indigo"
            >
              ←
            </button>
            <button
              onClick={() => go(1)}
              aria-label="Next slide"
              className="grid h-10 w-10 place-items-center rounded-md border border-paper/30 font-mono text-paper transition hover:bg-paper hover:text-indigo"
            >
              →
            </button>
          </div>
        </div>
      </div>

      {/* photograph panel — Ken Burns zoom-out on the active slide */}
      <div className="relative order-1 min-h-[46vh] overflow-hidden bg-indigo-900 lg:order-2 lg:min-h-0">
        {slides.map((s, i) => (
          <div
            key={s.image}
            className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${
              i === index ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
            aria-hidden={i !== index}
          >
            <img
              key={i === index ? `active-${index}` : s.image}
              src={s.image}
              alt=""
              loading={i === 0 ? 'eager' : 'lazy'}
              onLoad={(e) => e.target.classList.add('img-loaded')}
              className={`fade-img h-full w-full object-cover ${i === index ? 'animate-kenburns' : ''}`}
            />
          </div>
        ))}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-indigo-900/45 via-transparent to-transparent lg:bg-gradient-to-r lg:from-indigo lg:via-indigo/10 lg:to-transparent" />
      </div>
    </section>
  );
}
