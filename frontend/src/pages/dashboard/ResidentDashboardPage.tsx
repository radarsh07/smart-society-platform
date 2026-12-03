import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  Share2,
  Copy,
  Check,
  ArrowUpRight,
  RefreshCw,
  UserCheck,
  UserX,
  Star,
  IndianRupee,
  MessageSquareWarning,
  CalendarClock,
  Package,
  Sparkles,
  ShoppingBag,
  KeyRound,
  ShieldCheck,
  CreditCard,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { dashboardApi } from '@/services/dashboardApi';
import { residentApi, visitorApi } from '@/services';
import type { ResidentDashboardData } from '@/types/dashboard';
import type { ResidentResponse } from '@/types/society';
import type { VisitorInvitationResponse } from '@/types/visitor';
import { TopBar } from '@/components/layout/TopBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useToast } from '@/hooks/useToast';

export function ResidentDashboardPage() {
  const { pushToast } = useToast();
  const [data, setData] = useState<ResidentDashboardData | null>(null);
  const [profile, setProfile] = useState<ResidentResponse | null>(null);
  const [invitations, setInvitations] = useState<VisitorInvitationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [visitorTab, setVisitorTab] = useState<'PENDING' | 'ACTIVE'>('PENDING');

  const loadAllData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [dashRes, profileRes, invRes] = await Promise.allSettled([
        dashboardApi.getResidentDashboard(),
        residentApi.getMyProfile(),
        visitorApi.listInvitations(0, 50, 'createdAt', 'DESC'),
      ]);

      if (dashRes.status === 'fulfilled') setData(dashRes.value.data);
      if (profileRes.status === 'fulfilled') setProfile(profileRes.value);
      if (invRes.status === 'fulfilled') setInvitations(invRes.value.content || []);
    } catch {
      // Graceful fallback
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const gatePassToken = profile?.gatePassToken || 'GP-RES-6-101';
  const flatNumber = profile?.flatNumber || '101';
  const buildingName = profile?.buildingName || 'Lavender';
  const residentName = profile?.fullName || 'Resident';

  const pendingVisitors = invitations.filter((i) => i.passStatus === 'PENDING');
  const activeVisitors = invitations.filter((i) => i.passStatus === 'APPROVED' || i.passStatus === 'ACTIVE');

  const handleCopyToken = () => {
    navigator.clipboard.writeText(gatePassToken);
    setCopiedToken(true);
    pushToast({
      type: 'success',
      title: 'Token Copied',
      description: `Gate token ${gatePassToken} copied to clipboard.`,
    });
    setTimeout(() => setCopiedToken(false), 3000);
  };

  const handleSharePass = async () => {
    const shareText = `Society Gate Pass\nResident: ${residentName} (Flat ${flatNumber}, ${buildingName})\nToken: ${gatePassToken}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Gate Pass - Flat ${flatNumber}`,
          text: shareText,
        });
        pushToast({
          type: 'success',
          title: 'Gate Pass Shared',
          description: 'Pass details shared.',
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    handleCopyToken();
  };

  const handleApproveVisitor = async (invitationId: number, visitorName: string) => {
    setActionLoadingId(invitationId);
    try {
      await visitorApi.approveInvitation(invitationId, {
        passStatus: 'APPROVED',
        notes: `Approved by resident ${residentName}`,
      });
      pushToast({
        type: 'success',
        title: 'Visitor Approved',
        description: `Entry granted for ${visitorName}.`,
      });
      loadAllData(true);
    } catch (err: any) {
      pushToast({
        type: 'error',
        title: 'Approval Failed',
        description: err?.response?.data?.message || 'Could not approve visitor.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectVisitor = async (invitationId: number, visitorName: string) => {
    setActionLoadingId(invitationId);
    try {
      await visitorApi.approveInvitation(invitationId, {
        passStatus: 'REJECTED',
        notes: `Rejected by resident ${residentName}`,
      });
      pushToast({
        type: 'error',
        title: 'Visitor Denied',
        description: `Entry denied for ${visitorName}.`,
      });
      loadAllData(true);
    } catch (err: any) {
      pushToast({
        type: 'error',
        title: 'Action Failed',
        description: err?.response?.data?.message || 'Could not reject visitor.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleMarkAsTrusted = async (item: VisitorInvitationResponse) => {
    try {
      await visitorApi.createTrustedVisitor({
        residentId: profile?.id || item.residentId || 6,
        visitorName: item.visitorName,
        visitorPhone: item.visitorPhone,
        visitorCompany: item.visitorCompany || 'Frequent Guest',
        notes: `Trusted visitor for Flat ${flatNumber}`,
      });
      pushToast({
        type: 'success',
        title: 'Trusted Visitor Added',
        description: `${item.visitorName} added to trusted visitors.`,
      });
      loadAllData(true);
    } catch (err: any) {
      pushToast({
        type: 'error',
        title: 'Could not mark trusted',
        description: err?.response?.data?.message || 'Failed to save trusted visitor.',
      });
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <section className="space-y-6 animate-fade-up">
      <TopBar
        title="Resident Dashboard"
        action={
          <button
            type="button"
            onClick={() => loadAllData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/80 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition active:scale-95"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-emerald-400 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* 1. DIGITAL GATE PASS HERO */}
      <div className="relative overflow-hidden rounded-[2rem] border border-emerald-500/30 bg-gradient-to-br from-emerald-950/75 via-slate-900/95 to-slate-950 p-6 sm:p-8 shadow-2xl">
        <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Resident Gate Pass
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {residentName}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-emerald-300 font-semibold">
                Flat {flatNumber}
              </span>
              <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-slate-300 font-medium">
                {buildingName}
              </span>
            </div>
          </div>

          {/* Interactive Token Box */}
          <div className="w-full lg:w-auto rounded-2xl border border-emerald-500/30 bg-slate-950/90 p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between gap-6">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Pass Token
                </span>
                <div className="font-mono text-2xl sm:text-3xl font-black text-emerald-400 tracking-wider select-all">
                  {gatePassToken}
                </div>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                <QrCode className="h-6 w-6" />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleSharePass}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </button>
              <button
                type="button"
                onClick={handleCopyToken}
                className="flex-1 px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-bold text-xs transition flex items-center justify-center gap-1.5 active:scale-95"
              >
                {copiedToken ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedToken ? 'Copied' : 'Copy'}</span>
              </button>
              <Link
                to="/visitors/entry"
                className="flex-1 px-4 py-2.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-bold text-xs transition flex items-center justify-center gap-1.5 active:scale-95"
              >
                <span>Invite</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE QUICK ACTION SHORTCUTS */}
      <div className="lg:hidden space-y-2.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
          Quick Actions
        </span>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { to: '/visitors/entry', label: 'Invite Guest', icon: QrCode, color: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30' },
            { to: '/billing', label: 'Pay Dues', icon: CreditCard, color: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30' },
            { to: '/complaints', label: 'Complaints', icon: MessageSquareWarning, color: 'text-rose-300 bg-rose-500/15 border-rose-500/30' },
            { to: '/parcels', label: 'Parcels', icon: Package, color: 'text-amber-300 bg-amber-500/15 border-amber-500/30' },
            { to: '/facilities', label: 'Facilities', icon: CalendarClock, color: 'text-purple-300 bg-purple-500/15 border-purple-500/30' },
            { to: '/services', label: 'Services', icon: Sparkles, color: 'text-teal-300 bg-teal-500/15 border-teal-500/30' },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.to}
                to={tile.to}
                className="flex flex-col items-center justify-center p-3 rounded-2xl border border-white/10 glass-panel hover:border-white/20 text-center active:scale-95 transition"
              >
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl border mb-1.5 ${tile.color}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold text-white">{tile.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 2. VISITOR GATE APPROVALS WITH INTERACTIVE TABS */}
      <div className="rounded-[2rem] border border-amber-500/30 glass-panel p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-lg font-bold text-white">Visitor Approvals</h3>
            <div className="inline-flex rounded-xl border border-white/10 bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setVisitorTab('PENDING')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition flex items-center gap-1.5 ${
                  visitorTab === 'PENDING' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>Pending</span>
                <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${visitorTab === 'PENDING' ? 'bg-slate-950/20 text-slate-950' : 'bg-white/10 text-slate-300'}`}>
                  {pendingVisitors.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setVisitorTab('ACTIVE')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition flex items-center gap-1.5 ${
                  visitorTab === 'ACTIVE' ? 'bg-emerald-400 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>Active</span>
                <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${visitorTab === 'ACTIVE' ? 'bg-slate-950/20 text-slate-950' : 'bg-white/10 text-slate-300'}`}>
                  {activeVisitors.length}
                </span>
              </button>
            </div>
          </div>

          <Link
            to="/visitors/logs"
            className="inline-flex items-center gap-1 text-xs px-3.5 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-300 font-semibold transition self-start sm:self-auto"
          >
            <span>Visitor Logs</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {visitorTab === 'PENDING' ? (
          pendingVisitors.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-6 text-center">
              <p className="text-sm font-medium text-slate-400">No pending visitor approvals</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pendingVisitors.map((v) => (
                <div
                  key={v.id}
                  className="rounded-3xl border border-amber-500/40 bg-slate-950/80 p-5 space-y-4 shadow-xl"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        WAITING AT GATE
                      </span>
                      <h4 className="text-lg font-bold text-white">{v.visitorName}</h4>
                      <p className="text-xs text-slate-300 font-mono">{v.visitorPhone}</p>
                      <p className="text-xs text-slate-400">
                        {v.visitorCompany || 'Guest'} • {v.purpose || 'Personal Visit'}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-slate-400 bg-slate-900 px-2.5 py-1 rounded-lg border border-white/10">
                      {v.qrCodeToken}
                    </span>
                  </div>

                  <div className="flex gap-3 pt-1">
                    <button
                      disabled={actionLoadingId === v.id}
                      onClick={() => handleRejectVisitor(v.id, v.visitorName)}
                      className="flex-1 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-bold text-xs transition disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                    >
                      <UserX className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </button>
                    <button
                      disabled={actionLoadingId === v.id}
                      onClick={() => handleApproveVisitor(v.id, v.visitorName)}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-bold text-xs transition shadow-lg shadow-emerald-500/20 disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>Approve</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeVisitors.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-6 text-center">
            <p className="text-sm font-medium text-slate-400">No active guests inside</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeVisitors.slice(0, 6).map((av) => (
              <div
                key={av.id}
                className="rounded-2xl border border-emerald-500/20 bg-slate-950/70 p-4 space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h5 className="font-bold text-white text-sm">{av.visitorName}</h5>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                      APPROVED
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">{av.visitorPhone}</p>
                  <p className="text-[11px] text-slate-500 font-mono">{av.qrCodeToken}</p>
                </div>
                <button
                  onClick={() => handleMarkAsTrusted(av)}
                  className="w-full py-1.5 rounded-xl border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 font-bold text-[11px] transition inline-flex items-center justify-center gap-1.5"
                >
                  <Star className="h-3 w-3" />
                  <span>Mark as Trusted</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. SOCIETY METRICS OVERVIEW */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card title="Pending Dues" value={`₹${data?.pendingBills ?? 0}`} label="Pay Now" to="/billing" accent="amber" icon={IndianRupee} />
        <Card title="Active Tickets" value={data?.activeComplaints ?? 0} label="Complaints" to="/complaints" accent="cyan" icon={MessageSquareWarning} />
        <Card title="Facility Bookings" value={data?.upcomingFacilityBookings ?? 0} label="Facilities" to="/facilities" accent="emerald" icon={CalendarClock} />
        <Card title="Parcel Deliveries" value={data?.parcelNotifications ?? 0} label="Parcels" to="/parcels" accent="rose" icon={Package} />
      </div>

      {/* 4. QUICK ACTIONS & TRUSTED VISITORS */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-white/10 glass-panel p-6 space-y-4">
          <h3 className="text-base font-bold text-white">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { to: '/visitors/entry', title: 'Invite Visitor', sub: 'Gate Pass', icon: QrCode, accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30' },
              { to: '/services', title: 'Book Service', sub: 'Maintenance', icon: Sparkles, accent: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30' },
              { to: '/marketplace', title: 'Marketplace', sub: 'Buy & Sell', icon: ShoppingBag, accent: 'text-amber-300 bg-amber-500/15 border-amber-500/30' },
              { to: '/to-let', title: 'To-Let', sub: 'Rentals', icon: KeyRound, accent: 'text-purple-300 bg-purple-500/15 border-purple-500/30' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group rounded-2xl border border-white/10 bg-slate-950/70 p-4 hover:border-cyan-400/50 transition-all flex items-center gap-3"
                >
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform group-hover:scale-105 ${item.accent}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-400 truncate">{item.sub}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 glass-panel p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-300">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <h3 className="text-base font-bold text-white">Trusted Visitors</h3>
          </div>
          <div className="rounded-2xl bg-cyan-500/10 border border-cyan-500/20 p-4 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">Resident Token</p>
            <p className="text-sm font-mono font-bold text-white">{gatePassToken}</p>
          </div>
          <Link
            to="/visitors/entry"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
          >
            <span>Manage Visitors</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Card({
  title,
  value,
  label,
  to,
  accent,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  label: string;
  to: string;
  accent: 'amber' | 'cyan' | 'emerald' | 'rose';
  icon: LucideIcon;
}) {
  const styles = {
    amber: 'border-amber-500/20 hover:border-amber-400/50 text-amber-300 bg-amber-500/15',
    cyan: 'border-cyan-500/20 hover:border-cyan-400/50 text-cyan-300 bg-cyan-500/15',
    emerald: 'border-emerald-500/20 hover:border-emerald-400/50 text-emerald-300 bg-emerald-500/15',
    rose: 'border-rose-500/20 hover:border-rose-400/50 text-rose-300 bg-rose-500/15',
  }[accent];

  return (
    <Link
      to={to}
      className={`group rounded-3xl border glass-panel p-5 interactive-card flex flex-col justify-between space-y-4 ${styles.split(' ').slice(0, 2).join(' ')}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-extrabold text-white font-mono tabular-nums">{value}</p>
        </div>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 ${styles.split(' ').slice(2).join(' ')}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="text-xs font-semibold text-cyan-400 group-hover:text-cyan-300 flex items-center justify-between">
        <span>{label}</span>
        <ArrowUpRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
      </div>
    </Link>
  );
}
