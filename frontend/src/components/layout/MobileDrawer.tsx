import { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useRole, UserRole } from '@/context/RoleContext';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSwitchRole: () => void;
  onOpenSos: () => void;
}

export function MobileDrawer({ isOpen, onClose, onOpenSwitchRole, onOpenSos }: MobileDrawerProps) {
  const { role, theme, user, logout } = useRole();
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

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
    { label: 'Visitor Logs', to: '/visitors/logs' },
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
    { label: 'Staff Directory', to: '/staff' },
  ];

  const staffNav = [
    { label: 'Dashboard', to: '/dashboard/staff' },
    { label: 'Work Orders', to: '/complaints' },
    { label: 'Staff Directory', to: '/staff' },
    { label: 'Parcels', to: '/parcels' },
  ];

  const roleNavItems: Record<UserRole, typeof adminNav> = {
    ADMIN: adminNav,
    RESIDENT: residentNav,
    GUARD: guardNav,
    STAFF: staffNav,
  };

  const navItems = roleNavItems[role] || adminNav;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden">
      <div
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative flex w-[80%] max-w-xs flex-1 flex-col bg-slate-950 border-r border-white/10 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 p-4">
          <span className="text-sm font-bold text-white">Smart Society</span>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="p-4 border-b border-white/10 space-y-3">
          <div className="rounded-xl border border-white/10 bg-slate-900/60 p-3 space-y-1">
            <div className="flex items-center justify-between">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${theme.accentText}`}>
                {theme.badge}
              </span>
              <button
                onClick={() => {
                  onClose();
                  onOpenSwitchRole();
                }}
                className="rounded-md bg-white/10 hover:bg-white/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-300"
              >
                Switch
              </button>
            </div>
            <p className="text-sm font-semibold text-white truncate">
              {user?.fullName || user?.username || 'Member'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSos();
            }}
            className="w-full rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 text-left"
          >
            Emergency SOS
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `block rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                  isActive
                    ? `${theme.buttonBg} ${theme.buttonText}`
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="border-t border-white/10 p-4">
          <button
            onClick={() => {
              onClose();
              logout();
              navigate('/');
            }}
            className="w-full rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-center text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
