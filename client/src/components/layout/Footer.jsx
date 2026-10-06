import { Link } from 'react-router-dom';
import { Instagram, Linkedin, Mail, Youtube } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { useAuth } from '../../context/AuthContext';
import { Logo } from './Navbar';

export default function Footer() {
  const site = useSite();
  const { user } = useAuth();
  // A signed-in member has no use for a "Student login" link — drop any
  // footer entry that points at /login (however the admin may have renamed
  // it) and keep the rest of the column intact.
  const studentLinks = (site.footer.studentLinks || []).filter((l) => !(user && l.to === '/login'));
  return (
    <footer className="bg-indigo-900 text-paper">
      <div className="container-page grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-6">
          <Logo light />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-lavender">{site.footer.blurb}</p>
          <p className="mt-8 font-display text-2xl font-semibold text-paper">
            “{site.motto}”<span className="text-accent-400">.</span>
          </p>
        </div>

        <nav className="lg:col-span-3" aria-label="Platform">
          <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.28em] text-lavender/70">Platform</h3>
          <ul className="mt-5 space-y-3 text-sm">
            {site.footer.platformLinks.map((l) => (
              <li key={l.label}>
                <Link to={l.to} className="text-paper/75 transition hover:text-accent-300">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="lg:col-span-3">
          <nav aria-label="Students">
            <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.28em] text-lavender/70">Students</h3>
            <ul className="mt-5 space-y-3 text-sm">
              {studentLinks.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-paper/75 transition hover:text-accent-300">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-8">
            <a href={`mailto:${site.contact.email}`} className="flex items-center gap-2 text-sm text-paper/75 transition hover:text-accent-300">
              <Mail className="h-3.5 w-3.5" /> {site.contact.email}
            </a>
            <div className="mt-4 flex gap-2">
              {[
                { icon: Instagram, href: site.socials.instagram, label: 'Instagram' },
                { icon: Youtube, href: site.socials.youtube, label: 'YouTube' },
                { icon: Linkedin, href: site.socials.linkedin, label: 'LinkedIn' },
              ].map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-paper/20 text-paper/60 transition hover:border-accent-300 hover:text-accent-300"
                >
                  <Icon className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-paper/10">
        <div className="container-page flex flex-col items-start justify-between gap-2 py-5 font-mono text-[10px] uppercase tracking-[0.18em] text-paper/40 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} NSS MMMUT, Gorakhpur</p>
          <p>Records over claims · Not Me But You</p>
        </div>
      </div>
    </footer>
  );
}
