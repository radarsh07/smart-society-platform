import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  Calendar,
  Wrench,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { dashboardApi } from '@/services/dashboardApi';
import type { StaffDashboardData } from '@/types/dashboard';
import { TopBar } from '@/components/layout/TopBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export function StaffDashboardPage() {
  const [data, setData] = useState<StaffDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    dashboardApi
      .getStaffDashboard()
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
        Staff dashboard unavailable.
      </div>
    );
  }

  const totalTasks = data.pendingTasks + data.completedTasks;
  const completionPct = totalTasks > 0 ? Math.round((data.completedTasks / totalTasks) * 100) : 100;

  return (
    <section className="space-y-6 animate-fade-up">
      <TopBar
        title="Staff Dashboard"
        action={
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/80 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition active:scale-95"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-cyan-400 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Metric title="Assigned Tickets" value={data.assignedComplaints} accent="amber" icon={ClipboardList} />
        <Metric title="Pending Orders" value={data.pendingTasks} accent="rose" icon={Clock} />
        <Metric title="Completed" value={data.completedTasks} accent="emerald" icon={CheckCircle2} />
      </div>

      {/* Completion Progress Bar */}
      <div className="rounded-3xl border border-white/10 glass-panel p-6 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wider text-slate-300">Work Order Completion</span>
          <span className="font-mono font-bold text-cyan-300 tabular-nums">{completionPct}%</span>
        </div>
        <div className="h-3 w-full rounded-full bg-slate-950 border border-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 animate-bar-fill transition-all"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-white/10 glass-panel p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-300">
              <Calendar className="h-4 w-4" />
            </span>
            <h3 className="text-base font-bold text-white">Shift Status</h3>
          </div>
          <div className="rounded-2xl bg-slate-950/70 p-4 border border-white/10 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Attendance</span>
              <span className="font-semibold text-emerald-400">{data.attendanceSummary}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-white/5">
              <span className="text-slate-400">Schedule</span>
              <span className="text-white font-medium">{data.workSchedule}</span>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 glass-panel p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-300">
              <Wrench className="h-4 w-4" />
            </span>
            <h3 className="text-base font-bold text-white">Work Orders</h3>
          </div>
          <Link
            to="/complaints"
            className="group inline-flex items-center justify-between rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 px-5 py-3 text-xs font-bold text-slate-950 transition shadow-lg shadow-cyan-500/20"
          >
            <span>Open Work Orders</span>
            <ArrowUpRight className="h-4 w-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>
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
}: {
  title: string;
  value: number;
  accent: 'amber' | 'rose' | 'emerald';
  icon: LucideIcon;
}) {
  const styles = {
    amber: 'border-amber-500/25 hover:border-amber-400/50 text-amber-300 bg-amber-500/15',
    rose: 'border-rose-500/25 hover:border-rose-400/50 text-rose-300 bg-rose-500/15',
    emerald: 'border-emerald-500/25 hover:border-emerald-400/50 text-emerald-300 bg-emerald-500/15',
  }[accent];

  return (
    <Link
      to="/complaints"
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
