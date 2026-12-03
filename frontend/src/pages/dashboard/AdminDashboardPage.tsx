import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  ScanLine,
  MessageSquareWarning,
  IndianRupee,
  AlertCircle,
  CalendarClock,
  Wrench,
  RefreshCw,
  ArrowUpRight,
  UserPlus,
  Receipt,
  DoorOpen,
  FileBarChart2,
  CheckCircle2,
  BarChart3,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { dashboardApi } from '@/services/dashboardApi';
import { residentApi } from '@/services/societyApi';
import type { AdminDashboardData } from '@/types/dashboard';
import type { ResidentSummaryResponse } from '@/types/society';
import { TopBar } from '@/components/layout/TopBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

type AnalyticsTab = 'COMPLAINTS' | 'VISITORS' | 'FACILITIES';

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [pendingResidents, setPendingResidents] = useState<ResidentSummaryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeChart, setActiveChart] = useState<AnalyticsTab>('COMPLAINTS');
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);

  const loadDashboard = (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    Promise.allSettled([
      dashboardApi.getAdminDashboard(),
      residentApi.getPendingApprovals(),
    ])
      .then(([dashRes, pendRes]) => {
        if (dashRes.status === 'fulfilled') setData(dashRes.value.data);
        if (pendRes.status === 'fulfilled') setPendingResidents(pendRes.value || []);
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) {
    return (
      <div className="rounded-[2rem] border border-white/10 glass-panel p-12 text-center text-slate-400">
        Dashboard analytics currently unavailable.
      </div>
    );
  }

  const totalFlats = data.occupiedFlats + data.vacantFlats;
  const occupancyPct = totalFlats > 0 ? Math.round((data.occupiedFlats / totalFlats) * 100) : 0;
  const totalComplaints = data.pendingComplaints + data.resolvedComplaints;
  const resolutionPct = totalComplaints > 0 ? Math.round((data.resolvedComplaints / totalComplaints) * 100) : 100;

  const complaintEntries = Object.entries(data.complaintTrends || {});
  const maxComplaint = Math.max(...complaintEntries.map(([, v]) => v), 1);

  const visitorEntries = Object.entries(data.visitorTraffic || {});
  const maxVisitor = Math.max(...visitorEntries.map(([, v]) => v), 1);

  const facilityEntries = Object.entries(data.facilityUsage || {});
  const maxFacility = Math.max(...facilityEntries.map(([, v]) => v), 1);

  return (
    <section className="space-y-6 animate-fade-up">
      <TopBar
        title="Admin Overview"
        action={
          <button
            type="button"
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/80 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition active:scale-95 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-cyan-400 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        }
      />

      {pendingResidents.length > 0 && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-950/50 via-slate-900/90 to-slate-900/70 p-4 shadow-lg">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
              <UserPlus className="h-5 w-5" />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-full border border-amber-500/30">
                  {pendingResidents.length} Pending
                </span>
                <span className="text-sm text-white font-semibold">Resident Approvals</span>
              </div>
              <p className="text-xs text-slate-300">
                {pendingResidents[0].fullName} (@{pendingResidents[0].username}) • Flat {pendingResidents[0].flatNumber}, {pendingResidents[0].buildingName}
              </p>
            </div>
          </div>
          <Link
            to="/residents?tab=PENDING"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2 text-xs font-bold text-slate-950 transition whitespace-nowrap shadow-md shadow-amber-500/20"
          >
            <span>Review Applications</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Residents" value={data.totalResidents} accent="cyan" icon={Users} to="/residents" />
        <MetricCard label="Occupied Flats" value={data.occupiedFlats} sub={`Vacant: ${data.vacantFlats}`} accent="emerald" icon={Building2} to="/flats" />
        <MetricCard label="Visitors Today" value={data.visitorsToday} accent="amber" icon={ScanLine} to="/visitors/logs" />
        <MetricCard label="Pending Complaints" value={data.pendingComplaints} sub={`Resolved: ${data.resolvedComplaints}`} accent="rose" icon={MessageSquareWarning} to="/complaints" />
        <MetricCard label="Monthly Collection" value={`₹${data.monthlyMaintenanceCollection.toLocaleString()}`} accent="emerald" icon={IndianRupee} to="/billing" />
        <MetricCard label="Pending Dues" value={`₹${data.pendingPayments.toLocaleString()}`} accent="rose" icon={AlertCircle} to="/billing" />
        <MetricCard label="Active Bookings" value={data.activeFacilityBookings} accent="cyan" icon={CalendarClock} to="/facilities" />
        <MetricCard label="Service Staff" value={data.registeredServiceProviders} accent="amber" icon={Wrench} to="/staff" />
      </div>

      {/* Interactive Analytics + Health & Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Interactive Tabbed Analytics Chart (7 cols) */}
        <div className="lg:col-span-7 rounded-3xl border border-white/10 glass-panel p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
                <BarChart3 className="h-4 w-4" />
              </div>
              <h3 className="text-base font-bold text-white">
                {activeChart === 'COMPLAINTS'
                  ? 'Weekly Complaint Trends'
                  : activeChart === 'VISITORS'
                  ? 'Daily Visitor Traffic'
                  : 'Facility Utilization'}
              </h3>
            </div>

            <div className="inline-flex rounded-xl border border-white/10 bg-slate-950/90 p-1">
              {(
                [
                  { id: 'COMPLAINTS', label: 'Complaints' },
                  { id: 'VISITORS', label: 'Visitors' },
                  { id: 'FACILITIES', label: 'Facilities' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveChart(tab.id);
                    setHoveredBar(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    activeChart === tab.id
                      ? 'bg-cyan-400 text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {activeChart === 'COMPLAINTS' && (
            <div className="space-y-4 pt-2">
              <div className="flex items-end gap-3 h-52 pt-6 px-1">
                {complaintEntries.map(([day, val], idx) => {
                  const pct = Math.max(Math.round((val / maxComplaint) * 100), 10);
                  const isHovered = hoveredBar === day;
                  return (
                    <div
                      key={day}
                      onMouseEnter={() => setHoveredBar(day)}
                      onMouseLeave={() => setHoveredBar(null)}
                      className="flex-1 h-full flex flex-col items-center justify-end gap-2 cursor-pointer group"
                    >
                      <span
                        className={`text-xs font-mono font-bold transition-all ${
                          isHovered ? 'text-white scale-110' : 'text-cyan-300'
                        }`}
                      >
                        {val}
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-xl transition-all duration-300 animate-bar-grow ${
                            isHovered
                              ? 'bg-gradient-to-t from-cyan-500 to-sky-300 shadow-[0_0_20px_-4px_rgba(34,211,238,0.65)]'
                              : 'bg-gradient-to-t from-cyan-500/50 to-cyan-400/90'
                          }`}
                          style={{
                            height: `${pct}%`,
                            animationDelay: `${idx * 45}ms`,
                          }}
                        />
                      </div>
                      <span className="text-[11px] text-slate-400 group-hover:text-white uppercase font-semibold transition-colors">
                        {day}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeChart === 'VISITORS' && (
            <div className="space-y-4 pt-2">
              {visitorEntries.map(([slot, count], idx) => {
                const widthPct = Math.max(Math.round((count / maxVisitor) * 100), 6);
                return (
                  <div key={slot} className="space-y-1.5 group">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-300 group-hover:text-white transition-colors">{slot}</span>
                      <span className="text-amber-300 font-mono tabular-nums font-semibold">
                        {count} Visitors
                      </span>
                    </div>
                    <div className="w-full bg-slate-950/90 rounded-full h-3 overflow-hidden border border-white/10">
                      <div
                        className="bg-gradient-to-r from-amber-500 to-orange-400 h-full rounded-full animate-bar-fill transition-all"
                        style={{ width: `${widthPct}%`, animationDelay: `${idx * 60}ms` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeChart === 'FACILITIES' && (
            <div className="space-y-4 pt-2">
              {facilityEntries.map(([facility, count], idx) => {
                const widthPct = Math.max(Math.round((count / maxFacility) * 100), 6);
                return (
                  <div key={facility} className="space-y-1.5 group">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-300 group-hover:text-white transition-colors">{facility}</span>
                      <span className="text-emerald-300 font-mono tabular-nums font-semibold">
                        {count} Bookings
                      </span>
                    </div>
                    <div className="w-full bg-slate-950/90 rounded-full h-3 overflow-hidden border border-white/10">
                      <div
                        className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full animate-bar-fill transition-all"
                        style={{ width: `${widthPct}%`, animationDelay: `${idx * 60}ms` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Society Health + Quick Actions (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="rounded-3xl border border-white/10 glass-panel p-6 space-y-5">
            <h3 className="text-base font-bold text-white">Society Health</h3>

            <div className="grid grid-cols-2 gap-4">
              <ProgressRing label="Occupancy" pct={occupancyPct} sub={`${data.occupiedFlats}/${totalFlats} flats`} color="emerald" />
              <ProgressRing label="Resolution" pct={resolutionPct} sub={`${data.resolvedComplaints}/${totalComplaints} tickets`} color="cyan" />
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 glass-panel p-6 space-y-4 flex-1">
            <h3 className="text-base font-bold text-white">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <QuickLink to="/residents/new" icon={UserPlus} label="Add Resident" accent="text-cyan-300 bg-cyan-500/10 border-cyan-500/20" />
              <QuickLink to="/billing" icon={Receipt} label="Manage Bills" accent="text-emerald-300 bg-emerald-500/10 border-emerald-500/20" />
              <QuickLink to="/flats" icon={DoorOpen} label="Manage Flats" accent="text-purple-300 bg-purple-500/10 border-purple-500/20" />
              <QuickLink to="/reports" icon={FileBarChart2} label="Export Report" accent="text-amber-300 bg-amber-500/10 border-amber-500/20" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function MetricCard({
  label,
  value,
  sub,
  accent,
  icon: Icon,
  to,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent: 'cyan' | 'emerald' | 'amber' | 'rose';
  icon: LucideIcon;
  to: string;
}) {
  const accentStyles = {
    cyan: {
      card: 'border-cyan-500/20 hover:border-cyan-400/50',
      badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    },
    emerald: {
      card: 'border-emerald-500/20 hover:border-emerald-400/50',
      badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    },
    amber: {
      card: 'border-amber-500/20 hover:border-amber-400/50',
      badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    },
    rose: {
      card: 'border-rose-500/20 hover:border-rose-400/50',
      badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    },
  }[accent];

  return (
    <Link
      to={to}
      className={`group rounded-3xl border glass-panel p-5 interactive-card flex flex-col justify-between ${accentStyles.card}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform group-hover:scale-105 ${accentStyles.badge}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <div>
          <p className="text-2xl font-extrabold text-white font-mono tabular-nums">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
        </div>
        <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
      </div>
    </Link>
  );
}

function ProgressRing({
  label,
  pct,
  sub,
  color,
}: {
  label: string;
  pct: number;
  sub: string;
  color: 'emerald' | 'cyan';
}) {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(Math.max(pct, 0), 100) / 100) * circumference;
  const strokeColor = color === 'emerald' ? '#34d399' : '#22d3ee';

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 flex flex-col items-center text-center gap-2">
      <div className="relative h-20 w-20 flex items-center justify-center">
        <svg className="h-20 w-20 -rotate-90" viewBox="0 0 72 72">
          <circle cx="36" cy="36" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
          <circle
            cx="36"
            cy="36"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <span className="absolute text-sm font-bold font-mono tabular-nums text-white">{pct}%</span>
      </div>
      <div>
        <p className="text-xs font-bold text-white flex items-center justify-center gap-1">
          <CheckCircle2 className={`h-3.5 w-3.5 ${color === 'emerald' ? 'text-emerald-400' : 'text-cyan-400'}`} />
          <span>{label}</span>
        </p>
        <p className="text-[11px] text-slate-400">{sub}</p>
      </div>
    </div>
  );
}

function QuickLink({
  to,
  icon: Icon,
  label,
  accent,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  accent: string;
}) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-white/10 bg-slate-950/70 hover:bg-slate-900 hover:border-cyan-400/40 p-3.5 transition-all flex items-center gap-3"
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform group-hover:scale-105 ${accent}`}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="text-xs font-semibold text-slate-200 group-hover:text-white truncate">{label}</span>
    </Link>
  );
}
