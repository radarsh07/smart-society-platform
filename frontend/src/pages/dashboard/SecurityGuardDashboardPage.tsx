import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  LogIn,
  LogOut,
  Package,
  QrCode,
  ClipboardList,
  ShieldCheck,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { dashboardApi } from '@/services/dashboardApi';
import type { GuardDashboardData } from '@/types/dashboard';
import { TopBar } from '@/components/layout/TopBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export function SecurityGuardDashboardPage() {
  const [data, setData] = useState<GuardDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    dashboardApi
      .getGuardDashboard()
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) {
    return (
      <div className="rounded-[2rem] border border-white/10 glass-panel p-12 text-center text-slate-400">
        Security dashboard unavailable.
      </div>
    );
  }

  return (
    <section className="space-y-6 animate-fade-up">
      <TopBar
        title="Gate Security"
        action={
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/80 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition active:scale-95"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-amber-400 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric title="Waiting Approval" value={data.visitorsWaitingApproval} accent="amber" icon={Clock} to="/visitors/logs" />
        <Metric title="Today's Entries" value={data.todayEntries} accent="emerald" icon={LogIn} to="/visitors/logs" />
        <Metric title="Today's Exits" value={data.todayExits} accent="cyan" icon={LogOut} to="/visitors/logs" />
        <Metric title="Pending Parcels" value={data.pendingParcels} accent="rose" icon={Package} to="/parcels" />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-white/10 glass-panel p-6 space-y-4">
          <h3 className="text-base font-bold text-white">Quick Actions</h3>
          <div className="flex flex-col gap-3">
            <Link
              to="/visitors/entry"
              className="group flex items-center justify-between rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 p-4 text-sm font-bold text-slate-950 transition shadow-lg shadow-amber-500/20"
            >
              <span className="flex items-center gap-2.5">
                <QrCode className="h-4 w-4" />
                Gate Check-In
              </span>
              <ArrowUpRight className="h-4 w-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </Link>
            <Link
              to="/visitors/logs"
              className="group flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/70 hover:border-cyan-400/40 p-4 text-sm font-medium text-slate-200 hover:text-white transition"
            >
              <span className="flex items-center gap-2.5">
                <ClipboardList className="h-4 w-4 text-cyan-400" />
                Visitor Logs &amp; Pass Lookup
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-white transition" />
            </Link>
            <Link
              to="/parcels"
              className="group flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/70 hover:border-rose-400/40 p-4 text-sm font-medium text-slate-200 hover:text-white transition"
            >
              <span className="flex items-center gap-2.5">
                <Package className="h-4 w-4 text-rose-400" />
                Parcel Reception
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-white transition" />
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 glass-panel p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <h3 className="text-base font-bold text-white">Entry Guidelines</h3>
          </div>
          <div className="space-y-3">
            {[
              { title: 'Trusted Visitors', detail: 'Verify phone number and grant entry.' },
              { title: 'Service Providers', detail: 'Verify assigned shift window.' },
              { title: 'Walk-in Visitors', detail: 'Confirm resident approval before opening barrier.' },
            ].map((rule) => (
              <div key={rule.title} className="rounded-2xl border border-white/10 bg-slate-950/60 p-3.5 text-xs">
                <p className="font-semibold text-white">{rule.title}</p>
                <p className="text-slate-400 mt-0.5">{rule.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Metric({
  title,
  value,
  accent,
  icon: Icon,
  to,
}: {
  title: string;
  value: number;
  accent: 'amber' | 'emerald' | 'cyan' | 'rose';
  icon: LucideIcon;
  to: string;
}) {
  const styles = {
    amber: 'border-amber-500/25 hover:border-amber-400/50 text-amber-300 bg-amber-500/15',
    emerald: 'border-emerald-500/25 hover:border-emerald-400/50 text-emerald-300 bg-emerald-500/15',
    cyan: 'border-cyan-500/25 hover:border-cyan-400/50 text-cyan-300 bg-cyan-500/15',
    rose: 'border-rose-500/25 hover:border-rose-400/50 text-rose-300 bg-rose-500/15',
  }[accent];

  return (
    <Link
      to={to}
      className={`group rounded-3xl border glass-panel p-5 interactive-card flex flex-col justify-between ${styles.split(' ').slice(0, 2).join(' ')}`}
    >
      <div className="flex items-start justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{title}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 ${styles.split(' ').slice(2).join(' ')}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3 flex items-end justify-between">
        <p className="text-3xl font-extrabold text-white font-mono tabular-nums">{value}</p>
        <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-white transition" />
      </div>
    </Link>
  );
}
