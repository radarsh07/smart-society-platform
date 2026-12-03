import { useEffect, useState } from 'react';
import { dashboardApi } from '@/services/dashboardApi';
import { residentApi, visitorApi } from '@/services';
import type { ResidentDashboardData } from '@/types/dashboard';
import type { ResidentResponse } from '@/types/society';
import type { VisitorInvitationResponse } from '@/types/visitor';
import { TopBar } from '@/components/layout/TopBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useToast } from '@/hooks/useToast';
import { Link } from 'react-router-dom';

export function ResidentDashboardPage() {
  const { pushToast } = useToast();
  const [data, setData] = useState<ResidentDashboardData | null>(null);
  const [profile, setProfile] = useState<ResidentResponse | null>(null);
  const [invitations, setInvitations] = useState<VisitorInvitationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedToken, setCopiedToken] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [dashRes, profileRes, invRes] = await Promise.allSettled([
        dashboardApi.getResidentDashboard(),
        residentApi.getMyProfile(),
        visitorApi.listInvitations(0, 50, 'createdAt', 'DESC'),
      ]);

      if (dashRes.status === 'fulfilled') {
        setData(dashRes.value.data);
      }
      if (profileRes.status === 'fulfilled') {
        setProfile(profileRes.value);
      }
      if (invRes.status === 'fulfilled') {
        setInvitations(invRes.value.content || []);
      }
    } catch {
      // Graceful fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const gatePassToken = profile?.gatePassToken || 'GP-RES-6-101';
  const flatNumber = profile?.flatNumber || '101';
  const buildingName = profile?.buildingName || 'Lavender';
  const residentName = profile?.fullName || 'Abhishek';

  // Filter incoming pending visitors specifically for this flat/resident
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
        // Fallback to clipboard if share cancelled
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
      loadAllData();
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
      loadAllData();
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
      loadAllData();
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
    <section className="space-y-6">
      <TopBar title="Resident Dashboard" />

      {/* 1. PERMANENT DIGITAL GATE PASS CARD (HERO) */}
      <div className="relative overflow-hidden rounded-[2rem] border border-emerald-500/30 bg-gradient-to-br from-emerald-950/80 via-slate-900/90 to-slate-950 p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
        <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
              Resident Gate Pass
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              {residentName} <span className="text-emerald-400 font-mono text-xl sm:text-2xl">({flatNumber} - {buildingName})</span>
            </h2>
          </div>

          {/* Token Box & Actions */}
          <div className="w-full lg:w-auto rounded-2xl border border-emerald-500/30 bg-slate-950/80 p-5 space-y-4 shadow-xl">
            <div className="text-center space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Pass Token
              </span>
              <div className="font-mono text-2xl sm:text-3xl font-black text-emerald-400 tracking-wider">
                {gatePassToken}
              </div>
              <span className="inline-block text-[10px] text-emerald-300 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-md">
                Active
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleSharePass}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95"
              >
                <span>Share Pass</span>
              </button>
              <button
                type="button"
                onClick={handleCopyToken}
                className="flex-1 px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-bold text-xs transition flex items-center justify-center gap-1.5 active:scale-95"
              >
                <span>{copiedToken ? 'Copied' : 'Copy Token'}</span>
              </button>
              <Link
                to="/visitors/entry"
                className="flex-1 px-4 py-2.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-bold text-xs transition text-center flex items-center justify-center gap-1.5 active:scale-95"
              >
                <span>Invite Visitor</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE QUICK ACTION SHORTCUTS */}
      <div className="lg:hidden space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
          Quick Actions
        </span>
        <div className="grid grid-cols-3 gap-2.5">
          <Link
            to="/visitors/entry"
            className="flex flex-col items-center justify-center p-3 rounded-2xl border border-white/10 bg-slate-900/70 hover:bg-slate-900 text-center active:scale-95 transition shadow-sm"
          >
            <span className="text-xs font-bold text-white">Invite Guest</span>
            <span className="text-[10px] text-slate-400">Gate Pass</span>
          </Link>

          <Link
            to="/billing"
            className="flex flex-col items-center justify-center p-3 rounded-2xl border border-white/10 bg-slate-900/70 hover:bg-slate-900 text-center active:scale-95 transition shadow-sm"
          >
            <span className="text-xs font-bold text-white">Pay Dues</span>
            <span className="text-[10px] text-slate-400">Billing</span>
          </Link>

          <Link
            to="/complaints"
            className="flex flex-col items-center justify-center p-3 rounded-2xl border border-white/10 bg-slate-900/70 hover:bg-slate-900 text-center active:scale-95 transition shadow-sm"
          >
            <span className="text-xs font-bold text-white">Complaints</span>
            <span className="text-[10px] text-slate-400">Support</span>
          </Link>

          <Link
            to="/parcels"
            className="flex flex-col items-center justify-center p-3 rounded-2xl border border-white/10 bg-slate-900/70 hover:bg-slate-900 text-center active:scale-95 transition shadow-sm"
          >
            <span className="text-xs font-bold text-white">Parcels</span>
            <span className="text-[10px] text-slate-400">Deliveries</span>
          </Link>

          <Link
            to="/facilities"
            className="flex flex-col items-center justify-center p-3 rounded-2xl border border-white/10 bg-slate-900/70 hover:bg-slate-900 text-center active:scale-95 transition shadow-sm"
          >
            <span className="text-xs font-bold text-white">Facilities</span>
            <span className="text-[10px] text-slate-400">Bookings</span>
          </Link>

          <Link
            to="/services"
            className="flex flex-col items-center justify-center p-3 rounded-2xl border border-white/10 bg-slate-900/70 hover:bg-slate-900 text-center active:scale-95 transition shadow-sm"
          >
            <span className="text-xs font-bold text-white">Services</span>
            <span className="text-[10px] text-slate-400">Home Care</span>
          </Link>
        </div>
      </div>

      {/* 2. VISITOR GATE APPROVALS */}
      <div className="rounded-[2rem] border border-amber-500/30 bg-slate-900/80 p-6 sm:p-7 backdrop-blur-xl shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            Visitor Approvals
            {pendingVisitors.length > 0 && (
              <span className="rounded-full bg-amber-500 text-slate-950 text-xs font-black px-2.5 py-0.5">
                {pendingVisitors.length} PENDING
              </span>
            )}
          </h3>

          <div className="flex items-center gap-2">
            <button
              onClick={loadAllData}
              className="text-xs px-3.5 py-2 rounded-xl border border-white/10 bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition"
            >
              Refresh
            </button>
            <Link
              to="/visitors/logs"
              className="text-xs px-3.5 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-300 font-semibold transition"
            >
              Visitor Logs →
            </Link>
          </div>
        </div>

        {/* Pending Visitor Cards */}
        {pendingVisitors.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-6 text-center">
            <p className="text-sm font-medium text-slate-400">No pending visitor approvals</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pendingVisitors.map((v) => (
              <div
                key={v.id}
                className="rounded-3xl border border-amber-500/40 bg-slate-950/70 p-5 space-y-4 shadow-xl"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                      WAITING AT GATE
                    </span>
                    <h4 className="text-lg font-bold text-white">{v.visitorName}</h4>
                    <p className="text-xs text-slate-300 font-mono">
                      Phone: <span className="text-cyan-300 font-bold">{v.visitorPhone}</span>
                    </p>
                    <p className="text-xs text-slate-400">
                      {v.visitorCompany || 'Guest'} • {v.purpose || 'Personal Visit'}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-slate-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-white/10">
                    {v.qrCodeToken}
                  </span>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    disabled={actionLoadingId === v.id}
                    onClick={() => handleRejectVisitor(v.id, v.visitorName)}
                    className="flex-1 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-bold text-xs transition disabled:opacity-50"
                  >
                    Reject
                  </button>
                  <button
                    disabled={actionLoadingId === v.id}
                    onClick={() => handleApproveVisitor(v.id, v.visitorName)}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-bold text-xs transition shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                  >
                    Approve Entry
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Currently Active/Checked-in Guests */}
        {activeVisitors.length > 0 && (
          <div className="pt-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Active Guests ({activeVisitors.length})
            </h4>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activeVisitors.slice(0, 3).map((av) => (
                <div
                  key={av.id}
                  className="rounded-2xl border border-emerald-500/20 bg-slate-950/60 p-4 space-y-2 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-white text-sm">{av.visitorName}</h5>
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                        APPROVED
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">{av.visitorPhone}</p>
                    <p className="text-[11px] text-slate-500">Token: {av.qrCodeToken}</p>
                  </div>
                  <button
                    onClick={() => handleMarkAsTrusted(av)}
                    className="w-full mt-2 py-1.5 rounded-xl border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 font-bold text-[11px] transition"
                  >
                    Mark as Trusted
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. SOCIETY METRICS OVERVIEW */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card title="Pending Dues" value={`₹${data?.pendingBills ?? 0}`} label="Pay Now" to="/billing" color="amber" />
        <Card title="Active Tickets" value={data?.activeComplaints ?? 0} label="Complaints" to="/complaints" color="cyan" />
        <Card title="Facility Bookings" value={data?.upcomingFacilityBookings ?? 0} label="Facilities" to="/facilities" color="emerald" />
        <Card title="Parcel Deliveries" value={data?.parcelNotifications ?? 0} label="Parcels" to="/parcels" color="rose" />
      </div>

      {/* 4. QUICK ACTIONS & PASS GUIDE */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 space-y-4">
          <h3 className="text-lg font-bold text-white">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/visitors/entry" className="rounded-2xl border border-white/10 bg-slate-950 p-4 hover:border-cyan-400 transition-colors">
              <p className="text-sm font-semibold text-white">Invite Visitor</p>
              <p className="text-xs text-slate-400 mt-1">Create Gate Pass</p>
            </Link>
            <Link to="/services" className="rounded-2xl border border-white/10 bg-slate-950 p-4 hover:border-cyan-400 transition-colors">
              <p className="text-sm font-semibold text-white">Book Service</p>
              <p className="text-xs text-slate-400 mt-1">Home Maintenance</p>
            </Link>
            <Link to="/marketplace" className="rounded-2xl border border-white/10 bg-slate-950 p-4 hover:border-cyan-400 transition-colors">
              <p className="text-sm font-semibold text-white">Marketplace</p>
              <p className="text-xs text-slate-400 mt-1">Buy & Sell</p>
            </Link>
            <Link to="/to-let" className="rounded-2xl border border-white/10 bg-slate-950 p-4 hover:border-cyan-400 transition-colors">
              <p className="text-sm font-semibold text-white">To-Let</p>
              <p className="text-xs text-slate-400 mt-1">Rental Listings</p>
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 space-y-4">
          <h3 className="text-lg font-bold text-white">Trusted Visitors</h3>
          <div className="rounded-2xl bg-cyan-500/10 border border-cyan-500/20 p-4 space-y-2">
            <p className="text-xs font-semibold text-cyan-300">Gate Pass Token</p>
            <p className="text-sm font-mono text-white">{gatePassToken}</p>
            <p className="text-xs text-slate-400">
              Trusted visitors enter directly without gate approval prompts.
            </p>
          </div>
          <Link
            to="/visitors/entry"
            className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
          >
            Manage Visitors →
          </Link>
        </div>
      </div>
    </section>
  );
}

function Card({ title, value, label, to, color }: { title: string; value: string | number; label: string; to: string; color: string }) {
  return (
    <article className="rounded-3xl border border-white/10 bg-slate-900/60 p-5 flex flex-col justify-between space-y-3">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{title}</p>
        <p className="mt-2 text-2xl font-extrabold text-white font-mono">{value}</p>
      </div>
      <Link to={to} className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center justify-between">
        <span>{label}</span>
        <span>→</span>
      </Link>
    </article>
  );
}
