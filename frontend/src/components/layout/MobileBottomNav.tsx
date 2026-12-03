import { NavLink, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useRole } from '@/context/RoleContext';
import { ROLE_BOTTOM_NAV } from '@/config/navigation';

interface MobileBottomNavProps {
  onOpenMenu: () => void;
}

export function MobileBottomNav({ onOpenMenu }: MobileBottomNavProps) {
  const { role, theme } = useRole();
  const location = useLocation();
  const navItems = ROLE_BOTTOM_NAV[role] || ROLE_BOTTOM_NAV.RESIDENT;

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-slate-950/95 px-2 py-1.5 backdrop-blur-2xl lg:hidden shadow-[0_-8px_30px_rgba(0,0,0,0.6)]"
      style={{ paddingBottom: 'calc(0.45rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="mx-auto flex max-w-md items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.to;

          return (
            <NavLink
              key={item.to}
              to={item.to!}
              className={`flex flex-1 flex-col items-center justify-center py-1 transition-all active:scale-90 ${
                isActive ? `${theme.accentText} font-bold` : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-xl transition-all ${
                  isActive ? `${theme.accentBg} ${theme.accentBorder} border shadow-sm` : ''
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="mt-1 text-[10px] tracking-tight">{item.label}</span>
              {isActive && (
                <span className={`mt-0.5 h-1 w-4 rounded-full ${theme.buttonBg}`} />
              )}
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-1 flex-col items-center justify-center py-1 text-slate-400 hover:text-white active:scale-90 transition"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/5 border border-white/10">
            <Menu className="h-4 w-4" />
          </span>
          <span className="mt-1 text-[10px] font-medium tracking-tight">More</span>
        </button>
      </div>
    </nav>
  );
}
