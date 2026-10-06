import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, Shield, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';

const LINKS = [
  { to: '/events', label: 'Events' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/reports', label: 'Reports' },
  { to: '/about', label: 'About' },
];

export function Logo({ light = false }) {
  return (
    <Link to="/" className="flex items-center gap-3" aria-label="NSS MMMUT home">
      <span className="flex items-center gap-2">
        <img
          src="/images/mmmut-logo.png"
          alt="Madan Mohan Malaviya University of Technology, Gorakhpur"
          className="h-11 w-11 rounded border border-lavender/60 bg-white object-contain p-0.5"
        />
        <span className={`h-8 w-px ${light ? 'bg-paper/25' : 'bg-lavender'}`} aria-hidden="true" />
        <img
          src="/images/nss-logo.png"
          alt="NSS emblem — Not Me But You"
          className="h-11 w-11 rounded border border-lavender/60 bg-white object-contain p-0.5"
        />
      </span>
      <span className={`font-display text-[1.2rem] font-bold tracking-tight ${light ? 'text-paper' : 'text-indigo'}`}>
        NSS <span className={light ? 'font-medium text-lavender' : 'font-medium text-mauve'}>MMMUT</span>
      </span>
    </Link>
  );
}

export default function Navbar() {
  const { user, isStaff, logout, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const userMenuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenu(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const linkCls = ({ isActive }) =>
    `font-mono text-[10px] font-medium uppercase tracking-[0.22em] transition-colors pb-1 border-b-2 ${
      isActive ? 'border-accent text-indigo' : 'border-transparent text-mauve hover:text-indigo'
    }`;

  async function handleLogout() {
    setUserMenu(false);
    setMenuOpen(false);
    await logout();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-50 border-b border-lavender/50 bg-white/90 backdrop-blur-md">
      <div className="container-page flex h-[68px] items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkCls}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {/* While /auth/me is still resolving, hold the slot with a
              placeholder — flashing "Student login" on every reload for a
              signed-in member is exactly the bug we are fixing. */}
          {loading && !user && (
            <span
              aria-hidden="true"
              className="hidden h-9 w-28 animate-pulse rounded border border-lavender/50 bg-ink-50 sm:block"
            />
          )}
          {!user && !loading && (
            <Button to="/login" size="sm" className="hidden sm:inline-flex">
              Student login
            </Button>
          )}
          {user && (
            <div className="relative hidden sm:block" ref={userMenuRef}>
              <button
                onClick={() => setUserMenu((v) => !v)}
                className="flex items-center gap-2.5 rounded-lg border border-lavender bg-white py-1 pl-1 pr-3 transition hover:border-indigo/40"
                aria-haspopup="menu"
                aria-expanded={userMenu}
              >
                <Avatar name={user.name} src={user.profilePhoto} size="sm" />
                <span className="max-w-[110px] truncate text-xs font-semibold text-indigo">{user.name.split(' ')[0]}</span>
              </button>
              {userMenu && (
                <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-lavender bg-white shadow-pop">
                  <div className="border-b border-lavender/60 px-4 py-3">
                    <p className="truncate font-display text-sm font-semibold text-indigo">{user.name}</p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-mauve">{user.email}</p>
                  </div>
                  <Link to="/student" onClick={() => setUserMenu(false)} className="flex items-center gap-2.5 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-mauve transition hover:bg-indigo-50 hover:text-indigo">
                    <LayoutDashboard className="h-3.5 w-3.5" /> My record
                  </Link>
                  {isStaff && (
                    <Link to="/admin" onClick={() => setUserMenu(false)} className="flex items-center gap-2.5 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-mauve transition hover:bg-indigo-50 hover:text-indigo">
                      <Shield className="h-3.5 w-3.5" /> Operations
                    </Link>
                  )}
                  <button onClick={handleLogout} className="flex w-full items-center gap-2.5 border-t border-lavender/60 px-4 py-2.5 text-left font-mono text-[11px] uppercase tracking-[0.14em] text-red-800 transition hover:bg-red-50">
                    <LogOut className="h-3.5 w-3.5" /> Sign out
                  </button>
                </div>
              )}
            </div>
          )}
          <button
            className="grid h-10 w-10 place-items-center rounded-lg text-indigo hover:bg-indigo-50 lg:hidden"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-lavender/50 bg-white lg:hidden">
          <nav className="container-page flex flex-col py-4" aria-label="Mobile">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `border-b border-lavender/50 py-3.5 font-mono text-[11px] uppercase tracking-[0.22em] ${
                    isActive ? 'text-accent' : 'text-mauve'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <div className="py-5">
              {user ? (
                <>
                  <Link to="/student" onClick={() => setMenuOpen(false)} className="block py-2 font-mono text-[11px] uppercase tracking-[0.22em] text-mauve">
                    My record
                  </Link>
                  {isStaff && (
                    <Link to="/admin" onClick={() => setMenuOpen(false)} className="block py-2 font-mono text-[11px] uppercase tracking-[0.22em] text-mauve">
                      Operations
                    </Link>
                  )}
                  <button onClick={handleLogout} className="py-2 font-mono text-[11px] uppercase tracking-[0.22em] text-red-800">
                    Sign out
                  </button>
                </>
              ) : loading ? (
                <span
                  aria-hidden="true"
                  className="block h-10 w-full animate-pulse rounded border border-lavender/50 bg-ink-50"
                />
              ) : (
                <Button to="/login" onClick={() => setMenuOpen(false)} className="w-full">
                  Student login
                </Button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
