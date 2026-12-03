import type { ReactNode } from 'react';

interface TopBarProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function TopBar({ title, action }: TopBarProps) {
  return (
    <header className="mb-4 sm:mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
      <div className="flex items-center gap-3">
        <span className="h-6 w-1 rounded-full bg-gradient-to-b from-cyan-400 to-blue-500" />
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{title}</h1>
      </div>
      {action && <div>{action}</div>}
    </header>
  );
}
