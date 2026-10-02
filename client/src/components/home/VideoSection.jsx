import { useState } from 'react';
import { Play } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import Button from '../ui/Button';
import Reveal from '../ui/Reveal';

/**
 * "NSS in motion" — a cinema band.
 *
 * This deliberately does NOT repeat the Flipbook's copy-left / media-right
 * split that sits directly above it. Instead the band owns its own rhythm: a
 * standfirst row (eyebrow + headline, then the description and the channel
 * link), and below it one wide 16:9 frame spanning the whole container. That
 * contrast in structure — narrow split, then one big full-width image — is
 * what stops the section reading as a disconnected rerun.
 *
 * Editable in Admin → Site Content. The YouTube iframe is only mounted after
 * the visitor presses play, so the embed never costs anything on first paint.
 */
export default function VideoSection() {
  const site = useSite();
  const { video: V } = site;
  const [playing, setPlaying] = useState(false);
  // maxresdefault only exists for videos uploaded in HD — degrade quietly
  // instead of showing a broken poster.
  const [hdPoster, setHdPoster] = useState(true);

  const poster = `https://i.ytimg.com/vi/${V.youtubeId}/${hdPoster ? 'maxresdefault' : 'hqdefault'}.jpg`;

  return (
    <section className="relative overflow-hidden bg-indigo-900 py-24 sm:py-32">
      {/* a single accent hairline marks the top edge of the band */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent"
      />

      <div className="container-page">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <Reveal className="max-w-2xl">
            <p className="eyebrow text-accent-300">{V.eyebrow}</p>
            <h2 className="mt-5 font-display text-3xl font-bold leading-[1.08] text-paper sm:text-4xl">
              {V.title}
            </h2>
          </Reveal>
          <Reveal delay={100} className="max-w-sm lg:shrink-0 lg:pb-1">
            <p className="text-[15px] leading-[1.85] text-lavender">{V.description}</p>
            {V.channelUrl && (
              <Button href={V.channelUrl} variant="outline-light" className="mt-6">
                {V.channelLabel}
              </Button>
            )}
          </Reveal>
        </div>

        {V.youtubeId && (
          <Reveal delay={160} className="mt-12">
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-paper/15 bg-ink-900">
              {playing ? (
                <iframe
                  src={`https://www.youtube.com/embed/${V.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
                  title={V.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full"
                />
              ) : (
                <button
                  onClick={() => setPlaying(true)}
                  className="group absolute inset-0 h-full w-full"
                  aria-label={`Play video: ${V.title}`}
                >
                  <img
                    src={poster}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={() => setHdPoster(false)}
                    className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.025]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-ink-900/70 via-ink-900/15 to-ink-900/25 transition-opacity duration-500 group-hover:opacity-80"
                  />
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="grid h-16 w-16 place-items-center rounded-full bg-accent text-white ring-1 ring-white/25 transition-transform duration-300 group-hover:scale-105 sm:h-20 sm:w-20">
                      <Play className="ml-1 h-6 w-6 sm:h-7 sm:w-7" fill="currentColor" />
                    </span>
                  </span>
                  <span className="sr-only">Plays on YouTube</span>
                </button>
              )}
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
