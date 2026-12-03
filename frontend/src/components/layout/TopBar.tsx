interface TopBarProps {
  title: string;
  subtitle?: string;
}

export function TopBar({ title }: TopBarProps) {
  return (
    <header className="mb-4 sm:mb-6 flex items-center justify-between border-b border-white/10 pb-4">
      <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{title}</h1>
    </header>
  );
}
