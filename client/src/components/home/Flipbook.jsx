import { useEffect, useRef, useState } from 'react';
import { Download, Maximize2, Minus, Plus, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { PageFlip } from 'page-flip';
import { site } from '../../content/site';
import Button from '../ui/Button';

const { brochure: B } = site;

/**
 * "Special publication" — a true page-turn powered by StPageFlip:
 * grab the corner and drag it — the page curls under your cursor,
 * you can hold it mid-air, and releasing either completes the flip
 * or settles it back. Canvas-simulated light and bend, with flip SFX.
 */
export default function Flipbook() {
  const elRef = useRef(null);
  const wrapRef = useRef(null);
  const flipper = useRef(null);
  const audio = useRef(null);
  const [page, setPage] = useState(0); // current page index from the lib
  const [zoom, setZoom] = useState(false);
  const [muted, setMuted] = useState(false);
  // phones get a single-page portrait book; tablets/desktops get the two-page spread
  const [portrait] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  useEffect(() => {
    const el = elRef.current;
    // page-flip's destroy() REMOVES the host element from the DOM, which
    // breaks React StrictMode's double mount and hot reloads — so we mount
    // once per element and never destroy (unmount just leaves it dormant).
    if (!el || el.dataset.pfMounted === '1') {
      flipper.current = el?.__pf ?? null; // restore handle on StrictMode remount
      return undefined;
    }
    el.dataset.pfMounted = '1';
    const pf = new PageFlip(el, {
      width: portrait ? 330 : 440, // single page — scaled to fit the wrapper
      height: portrait ? 446 : 594,
      size: 'stretch',
      minWidth: portrait ? 200 : 280,
      maxWidth: portrait ? 440 : 1600,
      minHeight: portrait ? 260 : 300,
      maxHeight: portrait ? 446 : 1100,
      showCover: true,
      maxShadowOpacity: 0.5,
      flippingTime: 950,
      usePortrait: portrait, // single-page mode on phones so the spread never overflows
      mobileScrollSupport: true,
      swipeDistance: 18,
    });
    pf.loadFromImages(B.pages);
    pf.on('flip', (e) => {
      setPage(e.data);
      if (!mutedRef.current) {
        try {
          audio.current ||= new Audio('/sfx/page-flip.wav');
          audio.current.currentTime = 0;
          audio.current.volume = 0.55;
          audio.current.play();
        } catch {
          /* the flip still happened */
        }
      }
    });
    el.__pf = pf;
    flipper.current = pf;
    return () => {
      flipper.current = el.__pf ?? null;
    };
  }, [portrait]);

  const totalPages = B.pages.length;
  const label = `${Math.min(page + 1, totalPages)} / ${totalPages}`;

  return (
    <section id="magazine" className="bg-paper py-24 sm:py-32">
      <div className="container-page grid items-center gap-12 lg:grid-cols-12">
        {/* copy */}
        <div className="lg:col-span-4">
          <p className="inline-flex items-center gap-2 rounded-[3px] border border-accent-200 bg-accent-50 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-accent-700">
            {B.eyebrow}
          </p>
          <h2 className="mt-5 font-display text-4xl font-bold leading-[1.02] text-ink sm:text-5xl">
            {B.title}
            <br />
            <span className="text-accent">{B.titleAccent}</span>
          </h2>
          <p className="mt-5 text-[15px] leading-[1.85] text-mauve">{B.description}</p>
          <ul className="mt-6 space-y-2.5">
            {B.points.map((p) => (
              <li key={p} className="flex items-center gap-2.5 text-sm font-medium text-ink/80">
                <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-[3px] bg-accent-50 text-[10px] font-bold text-accent-600">✓</span>
                {p}
              </li>
            ))}
          </ul>
          <Button href={B.pdfUrl} variant="cta" size="lg" className="mt-8">
            <Download className="h-4 w-4" /> {B.downloadLabel}
          </Button>
        </div>

        {/* book */}
        <div ref={wrapRef} className="min-w-0 lg:col-span-8">
          <div className="overflow-hidden rounded-xl border border-lavender/60 bg-white p-4 shadow-pop sm:p-8">
            <div
              className="origin-top"
              style={{
                transform: zoom ? 'scale(1.25)' : 'scale(1)',
                transition: 'transform 0.4s ease',
              }}
            >
              {/* StPageFlip renders its canvas here — the wrapper must have
                  real dimensions in stretch mode, hence the aspect ratio
                  (single-page ratio on phones, spread ratio on desktop) */}
              <div
                ref={elRef}
                style={{
                  width: 'min(100%, 880px)',
                  aspectRatio: portrait ? '440 / 594' : '880 / 594',
                  margin: '0 auto',
                }}
              />
            </div>

            {/* controls */}
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                onClick={() => flipper.current?.flipPrev()}
                aria-label="Previous page"
                className="grid h-10 w-10 place-items-center rounded-[3px] border border-lavender bg-white text-ink transition hover:bg-ink-50"
              >
                ←
              </button>
              <span className="min-w-16 text-center font-mono text-xs tracking-[0.2em] text-mauve">{label}</span>
              <button
                onClick={() => flipper.current?.flipNext()}
                aria-label="Next page"
                className="grid h-10 w-10 place-items-center rounded-[3px] border border-lavender bg-white text-ink transition hover:bg-ink-50"
              >
                →
              </button>
              <span className="mx-2 h-6 w-px bg-lavender/60" aria-hidden="true" />
              <button
                onClick={() => setZoom((z) => !z)}
                aria-label={zoom ? 'Zoom out' : 'Zoom in'}
                className={`grid h-10 w-10 place-items-center rounded-[3px] border transition ${
                  zoom ? 'border-indigo bg-indigo text-white' : 'border-lavender bg-white text-ink hover:bg-ink-50'
                }`}
              >
                {zoom ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </button>
              <button
                onClick={() => {
                  const el = wrapRef.current;
                  if (!el) return;
                  if (document.fullscreenElement) document.exitFullscreen();
                  else el.requestFullscreen?.();
                }}
                aria-label="Toggle fullscreen"
                className="grid h-10 w-10 place-items-center rounded-[3px] border border-lavender bg-white text-ink transition hover:bg-ink-50"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              <button
                onClick={() => flipper.current?.turnToPage(0)}
                aria-label="Back to cover"
                className="grid h-10 w-10 place-items-center rounded-[3px] border border-lavender bg-white text-ink transition hover:bg-ink-50"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute page sound' : 'Mute page sound'}
                className={`grid h-10 w-10 place-items-center rounded-[3px] border transition ${
                  muted ? 'border-lavender bg-white text-mauve' : 'border-indigo bg-indigo text-white'
                }`}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
