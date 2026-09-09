import { NavLink, Outlet } from 'react-router-dom';
import { Award, CalendarCheck2, LayoutDashboard, Trophy, UserRound } from 'lucide-react';

const TABS = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/events', label: 'My Events', icon: CalendarCheck2 },
  { to: '/student/impact', label: 'Impact', icon: Trophy },
  { to: '/student/achievements', label: 'Achievements', icon: Award },
  { to: '/student/profile', label: 'Profile', icon: UserRound },
];

export default function StudentLayout() {
  return (
    <div className="bg-paper">
      <div className="border-b border-lavender/50 bg-white">
        <div className="container-page">
          <nav className="flex gap-1 overflow-x-auto py-3 [scrollbar-width:none]" aria-label="Student portal">
            {TABS.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                    isActive ? 'bg-ink-900 text-white' : 'text-mauve hover:bg-ink-50'
                  }`
                }
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
      <div className="container-page py-10">
        <Outlet />
      </div>
    </div>
  );
}
