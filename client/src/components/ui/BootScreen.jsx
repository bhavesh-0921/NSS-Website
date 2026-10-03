import { site } from '../../content/site';

/**
 * First-paint screen for the live site content.
 *
 * It exists because the bundled `site.js` is a build-time snapshot and must
 * never be shown as if it were current — so the app holds here until the live
 * content arrives. That makes this the very first thing every visitor sees, so
 * it is built as the site's own masthead rather than a generic wheel: the same
 * logo lockup, wordmark and motto as the Navbar, over the same deep indigo the
 * hero uses, so the handoff to the homepage reads as one continuous surface.
 *
 * The progress rail is deliberately indeterminate — we can't know how long the
 * API will take, and a fake percentage would be a lie. It sweeps, it doesn't
 * fill. Under `prefers-reduced-motion` the sweep and the logo's breath stop and
 * the rail resolves to a solid accent line, so nothing here depends on motion
 * to make sense.
 *
 * Copy stays on the bundled `site.js` because there is no live content yet at
 * this point — that is the whole reason we are waiting.
 */
export default function BootScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative isolate grid min-h-screen place-items-center overflow-hidden bg-indigo-950 px-6 text-white"
    >
      {/* the two washes the hero lies over its photograph, reused here so the
          two screens share one light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-indigo-950 via-indigo-950/75 to-indigo-900/40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-900/50 via-transparent to-transparent"
      />

      <div className="relative z-10 flex animate-fade-up flex-col items-center text-center">
        {/* brand lockup — the Navbar's, verbatim, so this is the site rather
            than a screen standing in front of it */}
        <span className="flex items-center gap-3">
          <img
            src="/images/mmmut-logo.png"
            alt=""
            className="h-12 w-12 rounded border border-white/15 bg-white object-contain p-1"
          />
          <span aria-hidden="true" className="h-8 w-px bg-paper/25" />
          <img
            src="/images/nss-logo.png"
            alt=""
            className="h-12 w-12 animate-breathe rounded border border-white/15 bg-white object-contain p-1 motion-reduce:animate-none"
          />
        </span>

        <p className="mt-7 font-display text-2xl font-bold tracking-tight text-paper">
          NSS <span className="font-medium text-lavender">MMMUT</span>
        </p>

        <p className="mt-4 flex items-center gap-3 font-mono text-[10px] font-medium uppercase tracking-[0.3em] text-paper/60">
          <span aria-hidden="true" className="inline-block h-[7px] w-[7px] bg-accent-600" />
          {site.motto}
        </p>

        {/* progress rail — a hairline track and one travelling accent shaft */}
        <span className="relative mt-11 block h-[2px] w-52 overflow-hidden bg-white/15">
          <span className="block h-full w-1/3 animate-bootsweep bg-accent-600 motion-reduce:w-full motion-reduce:animate-none" />
        </span>

        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.3em] text-paper/40">
          Fetching the latest content
        </p>
      </div>
    </div>
  );
}