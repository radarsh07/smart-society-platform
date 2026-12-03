import { NavLink, useNavigate } from 'react-router-dom';
import { useRole, UserRole } from '@/context/RoleContext';

export function SidebarNav() {
  const { role, theme, user, logout } = useRole();
  const navigate = useNavigate();

  const adminNav = [
    { label: 'Overview', to: '/dashboard/admin' },
    { label: 'Society', to: '/society' },
    { label: 'Buildings', to: '/buildings' },
    { label: 'Flats', to: '/flats' },
    { label: 'Residents', to: '/residents' },
    { label: 'Staff', to: '/staff' },
    { label: 'Billing & Dues', to: '/billing' },
    { label: 'Complaints', to: '/complaints' },
    { label: 'Reports', to: '/reports' },
    { label: 'Audit Logs', to: '/audit' },
  ];

  const residentNav = [
    { label: 'Dashboard', to: '/dashboard/resident' },
    { label: 'Profile', to: '/resident-profile' },
    { label: 'Pay Dues', to: '/billing' },
    { label: 'Visitor Pass', to: '/visitors/entry' },
    { label: 'Complaints', to: '/complaints' },
    { label: 'Facilities', to: '/facilities' },
    { label: 'Marketplace', to: '/marketplace' },
    { label: 'To-Let', to: '/to-let' },
    { label: 'Services', to: '/services' },
    { label: 'Parcels', to: '/parcels' },
  ];

  const guardNav = [
    { label: 'Gate Console', to: '/dashboard/guard' },
    { label: 'Gate Check-In', to: '/visitors/entry' },
    { label: 'Visitor Logs', to: '/visitors/logs' },
    { label: 'Parcels', to: '/parcels' },
    { label: 'Visitors', to: '/visitors' },
  ];

  const staffNav = [
    { label: 'Dashboard', to: '/dashboard/staff' },
    { label: 'Work Orders', to: '/complaints' },
    { label: 'Staff Directory', to: '/staff' },
  ];

  const roleNavItems: Record<UserRole, typeof adminNav> = {
    ADMIN: adminNav,
    RESIDENT: residentNav,
    GUARD: guardNav,
    STAFF: staffNav,
  };

  const navItems = roleNavItems[role] || adminNav;

  return (
    <aside className="hidden lg:flex lg:w-64 lg:min-h-screen flex-col gap-6 border-r border-white/10 bg-slate-950/90 p-5 overflow-y-auto shrink-0">
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <span className="text-sm font-bold tracking-tight text-white">
            Smart Society
          </span>
          <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wider ${theme.accentBorder} ${theme.accentBg} ${theme.accentText}`}>
            {theme.badge}
          </span>
        </div>

        <div className="rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5">
          <p className="text-xs font-semibold text-white truncate">
            {user?.fullName || theme.userTitle}
          </p>
          <p className="text-[11px] text-slate-400 truncate">{theme.userSub}</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                isActive
                  ? `${theme.buttonBg} ${theme.buttonText}`
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto pt-4 border-t border-white/10">
        <button
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="w-full rounded-xl border border-white/10 bg-slate-900/60 hover:bg-rose-500/15 hover:border-rose-500/40 px-4 py-2.5 text-xs font-medium text-slate-300 hover:text-rose-200 transition text-left"
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}
