import { NavLink, Outlet } from 'react-router-dom';
import { CalendarCheck2, LayoutDashboard, UserRound } from 'lucide-react';

// No Impact / Achievements tabs — the points-and-badges system was retired.
// What remains is simply: the events you registered for, and your profile.
const TABS = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/events', label: 'My Events', icon: CalendarCheck2 },
  { to: '/student/profile', label: 'Profile', icon: UserRound },
];

export default function StudentLayout() {
  return (
    <div className="bg-paper">
      <div className="border-b border-lavender/50 bg-white">
        <div className="container-page">
          <nav className="no-scrollbar flex gap-1 overflow-x-auto py-3" aria-label="Student portal">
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
