import { NavLink, Outlet } from 'react-router-dom';
import { CalendarRange, FileDown, FolderHeart, Image, LayoutDashboard, Megaphone, PackageSearch, PanelsTopLeft, ShieldCheck, Trophy, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/site', label: 'Site Content', icon: PanelsTopLeft },
  { to: '/admin/media', label: 'Photos & Gallery', icon: Image },
  { to: '/admin/events', label: 'Events', icon: CalendarRange },
  { to: '/admin/campaigns', label: 'Campaigns', icon: Megaphone },
  { to: '/admin/campaigns/aayansh', label: 'AAYANSH', icon: FolderHeart, end: true },
  { to: '/admin/contributions', label: 'Contributions', icon: PackageSearch },
  { to: '/admin/impact', label: 'Impact & Recognition', icon: Trophy },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/reports', label: 'Reports & Exports', icon: FileDown },
];

export default function AdminLayout() {
  const { user } = useAuth();
  return (
    <div className="bg-paper">
      <div className="border-b border-lavender/50 bg-ink-900">
        <div className="container-page flex items-center justify-between gap-4 py-3.5">
          <div className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent-600 text-white">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="font-display text-sm font-bold text-white">NSS Operations</p>
              <p className="text-[11px] text-white/50">{user?.name} · {user?.role}</p>
            </div>
          </div>
        </div>
        <nav className="container-page flex gap-1 overflow-x-auto pb-3 [scrollbar-width:none]" aria-label="Admin">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  isActive ? 'bg-accent-600 text-white' : 'text-white/60 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <n.icon className="h-4 w-4" />
              {n.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="container-page py-10">
        <Outlet />
      </div>
    </div>
  );
}
