import { useRole } from '@/context/RoleContext';

interface MobileHeaderProps {
  onOpenMenu: () => void;
  onOpenSos: () => void;
  onOpenSwitchRole: () => void;
}

export function MobileHeader({ onOpenMenu, onOpenSos, onOpenSwitchRole }: MobileHeaderProps) {
  const { role, theme, user } = useRole();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-slate-950/90 px-4 py-3 backdrop-blur-xl lg:hidden">
      <div className="flex items-center gap-2.5">
        <button
          onClick={onOpenMenu}
          aria-label="Open Navigation Menu"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="flex flex-col">
          <span className="text-xs font-bold text-white">Smart Society</span>
          <span className={`text-[10px] font-medium ${theme.accentText} truncate max-w-[130px]`}>
            {user?.fullName || theme.name}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onOpenSos}
          type="button"
          className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-300"
        >
          SOS
        </button>

        <button
          onClick={onOpenSwitchRole}
          type="button"
          className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-bold uppercase ${theme.accentBorder} ${theme.accentBg} ${theme.accentText}`}
        >
          {role}
        </button>
      </div>
    </header>
  );
}
