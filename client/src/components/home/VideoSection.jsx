import { useState } from 'react';
import { Play } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import Button from '../ui/Button';
import Reveal from '../ui/Reveal';

/**
 * "NSS in motion" — click-to-play YouTube feature (loads the iframe
 * only after the visitor presses play). Editable in Admin → Site Content.
 */
export default function VideoSection() {
  const site = useSite();
  const { video: V } = site;
  const [playing, setPlaying] = useState(false);

  return (
    <section className="bg-indigo py-24 sm:py-32">
      <div className="container-page grid items-center gap-12 lg:grid-cols-12">
        <Reveal className="lg:col-span-4">
          <p className="eyebrow text-accent-300">{V.eyebrow}</p>
          <h2 className="mt-5 font-display text-3xl font-bold leading-[1.1] text-paper sm:text-4xl">{V.title}</h2>
          <p className="mt-5 text-[15px] leading-[1.85] text-lavender">{V.description}</p>
          <Button href={V.channelUrl} variant="outline-light" className="mt-8">
            {V.channelLabel}
          </Button>
        </Reveal>

        <Reveal delay={120} className="lg:col-span-8">
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-paper/15 bg-indigo-900 shadow-pop">
            {playing ? (
              <iframe
                src={`https://www.youtube.com/embed/${V.youtubeId}?autoplay=1&rel=0`}
                title={V.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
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
                  src={`https://i.ytimg.com/vi/${V.youtubeId}/maxresdefault.jpg`}
                  alt=""
                  className="h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-[1.03] group-hover:opacity-100"
                />
                <span className="absolute inset-0 grid place-items-center bg-indigo-900/30 transition group-hover:bg-indigo-900/10">
                  <span className="grid h-16 w-16 place-items-center rounded-full bg-accent text-white shadow-pop transition-transform duration-300 group-hover:scale-110">
                    <Play className="ml-0.5 h-6 w-6" fill="currentColor" />
                  </span>
                </span>
              </button>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
