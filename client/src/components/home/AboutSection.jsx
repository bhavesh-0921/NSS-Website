import { useSite } from '../../context/SiteContext';

/**
 * "01 — Who we are": editorial manifesto. Sticky serif statement left,
 * running text + the motto as a pull-quote right, wide photograph below
 * with a slow zoom-out. All copy/photos come from live site content.
 */
export default function AboutSection() {
  const site = useSite();
  return (
    <section id="about" className="bg-paper py-24 sm:py-32">
      <div className="container-page">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <p className="eyebrow">{site.about.eyebrow}</p>
              <h2 className="mt-6 font-display text-3xl font-medium leading-[1.15] text-ink sm:text-4xl lg:text-[2.75rem]">
                {site.about.statement}
              </h2>
            </div>
          </div>

          <div className="lg:col-span-7">
            {site.about.paragraphs.map((p) => (
              <p key={p.slice(0, 24)} className="mt-5 text-[15px] leading-[1.85] text-ink/70 first:mt-0">
                {p}
              </p>
            ))}

            <figure className="mt-12 border-l-2 border-accent-600 pl-6 sm:pl-8">
              <blockquote className="font-display text-2xl font-normal italic leading-[1.35] text-ink sm:text-[1.75rem]">
                “{site.motto}”
              </blockquote>
              <figcaption className="mt-4 font-mono text-[10px] font-medium uppercase tracking-[0.25em] text-ink/45">
                {site.about.mottoLabel}
              </figcaption>
              <p className="mt-5 max-w-lg text-sm leading-relaxed text-ink/60">{site.about.mottoText}</p>
            </figure>
          </div>
        </div>

        <figure className="mt-20">
          <div className="overflow-hidden">
            <img
              src={site.about.image}
              alt={site.about.imageCaption}
              loading="lazy"
              className="aspect-[16/9] w-full animate-kenburns-slow object-cover lg:aspect-[21/9]"
            />
          </div>
          <figcaption className="mt-3 flex items-baseline justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.18em] text-ink/40">
            <span>{site.about.imageCaption}</span>
            <span>NSS MMMUT</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
