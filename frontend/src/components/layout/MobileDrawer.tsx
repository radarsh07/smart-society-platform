import { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { X, Siren, ArrowLeftRight, LogOut, Building2 } from 'lucide-react';
import { useRole } from '@/context/RoleContext';
import { ROLE_NAV_ITEMS, ROLE_DRAWER_EXTRA } from '@/config/navigation';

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
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const baseNav = ROLE_NAV_ITEMS[role] || ROLE_NAV_ITEMS.ADMIN;
  const extraNav = ROLE_DRAWER_EXTRA[role] || [];
  const navItems = [...baseNav, ...extraNav];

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
          <div className="flex items-center gap-2">
            <Building2 className={`h-4 w-4 ${theme.accentText}`} />
            <span className="text-sm font-bold text-white">Smart Society</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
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
                className="inline-flex items-center gap-1 rounded-md bg-white/10 hover:bg-white/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-300"
              >
                <ArrowLeftRight className="h-3 w-3" />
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
            className="flex w-full items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 text-left"
          >
            <Siren className="h-4 w-4" />
            <span>Emergency SOS</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                    isActive
                      ? `${theme.buttonBg} ${theme.buttonText}`
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>

        <div className="border-t border-white/10 p-4">
          <button
            onClick={() => {
              onClose();
              logout();
              navigate('/');
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
