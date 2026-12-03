import { NavLink, useNavigate } from 'react-router-dom';
import { Building2, LogOut } from 'lucide-react';
import { useRole } from '@/context/RoleContext';
import { ROLE_NAV_ITEMS } from '@/config/navigation';

export function SidebarNav() {
  const { role, theme, user, logout } = useRole();
  const navigate = useNavigate();
  const navItems = ROLE_NAV_ITEMS[role] || ROLE_NAV_ITEMS.ADMIN;
  const displayName = user?.fullName || theme.userTitle;

  return (
    <aside className="hidden lg:flex lg:w-64 lg:min-h-screen flex-col gap-5 border-r border-white/10 bg-slate-950/95 p-5 overflow-y-auto shrink-0">
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <div className={`flex h-8 w-8 items-center justify-center rounded-xl border ${theme.accentBorder} ${theme.accentBg} ${theme.accentText}`}>
              <Building2 className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-tight text-white">
              Smart Society
            </span>
          </div>
          <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wider ${theme.accentBorder} ${theme.accentBg} ${theme.accentText}`}>
            {theme.badge}
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-3 flex items-center gap-3">
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-bold text-xs ${theme.accentBorder} ${theme.accentBg} ${theme.accentText}`}>
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{displayName}</p>
            <p className="text-[11px] text-slate-400 truncate">{theme.userSub}</p>
          </div>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-150 ${
                  isActive
                    ? `${theme.buttonBg} ${theme.buttonText} shadow-md`
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-auto pt-4 border-t border-white/10">
        <button
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-slate-900/60 hover:bg-rose-500/15 hover:border-rose-500/40 px-4 py-2.5 text-xs font-medium text-slate-300 hover:text-rose-200 transition text-left"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
