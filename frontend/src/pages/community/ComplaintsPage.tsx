import { useEffect, useState } from 'react';
import { Clock, History, Plus, CheckCircle2, UserCog, X } from 'lucide-react';
import { complaintApi, staffApi } from '@/services/communityApi';
import type { Complaint, ComplaintRequest, ComplaintPriority, Staff } from '@/types/community';
import { TopBar } from '@/components/layout/TopBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useToast } from '@/hooks/useToast';
import { useRole } from '@/context/RoleContext';

type ComplaintTab = 'PENDING' | 'HISTORY';

export function ComplaintsPage() {
  const { role, user } = useRole();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [activeTab, setActiveTab] = useState<ComplaintTab>('PENDING');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [assigningId, setAssigningId] = useState<number | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<number>(0);
  const { pushToast } = useToast();

  const [form, setForm] = useState<ComplaintRequest>({
    residentId: user?.id || 1,
    categoryId: 1,
    subject: '',
    description: '',
    priority: 'MEDIUM',
    assignedStaffId: 0,
    imageUrls: [],
  });

  const loadData = async (runAutoAssign = false) => {
    setLoading(true);
    try {
      const resComplaints: any = await complaintApi.getComplaints(0, 100);
      let items: Complaint[] = Array.isArray(resComplaints)
        ? resComplaints
        : Array.isArray(resComplaints?.data)
          ? resComplaints.data
          : (resComplaints?.data?.content || resComplaints?.content || []);

      if (
        runAutoAssign &&
        (role === 'ADMIN' || role === 'STAFF') &&
        items.some((c) => (c.status === 'OPEN' || c.status === ('PENDING' as any)) && !c.assignedStaffId)
      ) {
        try {
          const autoRes: any = await complaintApi.autoAssignPending();
          const count = autoRes?.data ?? autoRes ?? 0;
          if (count > 0) {
            const refreshed: any = await complaintApi.getComplaints(0, 100);
            items = Array.isArray(refreshed)
              ? refreshed
              : Array.isArray(refreshed?.data)
                ? refreshed.data
                : (refreshed?.data?.content || refreshed?.content || []);
          }
        } catch {
          // Ignore if reconcile fails silently
        }
      }

      setComplaints(items);
    } catch (err: any) {
      console.error('Failed to load complaints:', err);
      pushToast({ type: 'error', title: 'Failed to load complaints' });
    } finally {
      setLoading(false);
    }

    try {
      const resStaff: any = await staffApi.getStaff(0, 500);
      const staff: Staff[] = Array.isArray(resStaff)
        ? resStaff
        : Array.isArray(resStaff?.data)
          ? resStaff.data
          : (resStaff?.data?.content || resStaff?.content || []);
      setStaffList(staff);
    } catch (err) {
      console.warn('Staff list could not be loaded:', err);
    }
  };

  useEffect(() => {
    loadData(true);
  }, [role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: ComplaintRequest = {
        residentId: user?.id || form.residentId || 1,
        categoryId: form.categoryId,
        subject: form.subject,
        description: form.description,
        priority: form.priority,
        assignedStaffId: form.assignedStaffId && form.assignedStaffId > 0 ? form.assignedStaffId : undefined,
        imageUrls: form.imageUrls,
      };
      const res = await complaintApi.createComplaint(payload);
      const created = res.data;
      pushToast({
        type: 'success',
        title: 'Complaint Created',
        description: created?.assignedStaffName
          ? `Assigned to ${created.assignedStaffName}`
          : 'Queued for technician assignment.',
      });
      setShowModal(false);
      setForm({
        residentId: user?.id || 1,
        categoryId: 1,
        subject: '',
        description: '',
        priority: 'MEDIUM',
        assignedStaffId: 0,
        imageUrls: [],
      });
      setActiveTab('PENDING');
      await loadData(false);
    } catch (err: any) {
      console.error('Submission failed:', err);
      const msg = err?.response?.data?.message || 'Could not create complaint.';
      pushToast({ type: 'error', title: 'Submission failed', description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: number, newStatus: string) => {
    try {
      await complaintApi.updateStatus(id, newStatus);
      setComplaints(prev => prev.map(c => c.id === id ? { ...c, status: newStatus as any } : c));
      const movedToHistory = newStatus === 'RESOLVED' || newStatus === 'CLOSED';
      pushToast({
        type: 'success',
        title: movedToHistory ? 'Marked Done' : 'Status Updated',
        description: movedToHistory ? 'Moved to History.' : `Status updated to ${newStatus}.`,
      });
    } catch {
      pushToast({ type: 'error', title: 'Failed to update status' });
    }
  };

  const handleAssignStaff = async (complaintId: number) => {
    try {
      await complaintApi.assignComplaint(complaintId, selectedStaffId > 0 ? selectedStaffId : undefined);
      await loadData(false);
      pushToast({
        type: selectedStaffId > 0 ? 'success' : 'info',
        title: selectedStaffId > 0 ? 'Technician Assigned' : 'Ticket Unassigned',
      });
      setAssigningId(null);
    } catch {
      pushToast({ type: 'error', title: 'Assignment failed' });
    }
  };

  const isCompletedStatus = (status: string) => status === 'RESOLVED' || status === 'CLOSED';
  const pendingComplaints = complaints.filter((c) => !isCompletedStatus(c.status));
  const historyComplaints = complaints.filter((c) => isCompletedStatus(c.status));
  const displayedComplaints = activeTab === 'PENDING' ? pendingComplaints : historyComplaints;

  const getPriorityBadge = (priority: ComplaintPriority) => {
    switch (priority) {
      case 'URGENT': return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
      case 'HIGH': return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      case 'MEDIUM': return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30';
      case 'LOW': return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      default: return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'OPEN':
      case 'PENDING': return 'bg-amber-400/10 text-amber-300 border-amber-400/20';
      case 'IN_PROGRESS': return 'bg-cyan-400/10 text-cyan-300 border-cyan-400/20';
      case 'RESOLVED': return 'bg-emerald-400/10 text-emerald-300 border-emerald-400/20';
      case 'CLOSED': return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
      default: return 'bg-slate-400/10 text-slate-300 border-slate-400/20';
    }
  };

  return (
    <section className="space-y-6 animate-fade-up">
      <TopBar
        title={role === 'RESIDENT' ? 'My Complaints' : 'Complaints'}
        action={
          (role === 'RESIDENT' || role === 'ADMIN') && (
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-cyan-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-300 transition shadow-lg shadow-cyan-500/20"
            >
              <Plus className="h-4 w-4" />
              <span>Raise Complaint</span>
            </button>
          )
        }
      />

      {/* Tabs: Pending Work vs History */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('PENDING')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            activeTab === 'PENDING'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          <span>Pending Work</span>
          <span className="rounded-full bg-amber-500/25 text-amber-300 px-2 py-0.5 text-[10px] font-extrabold border border-amber-500/30">
            {pendingComplaints.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('HISTORY')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            activeTab === 'HISTORY'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <History className="h-3.5 w-3.5" />
          <span>History</span>
          <span className="rounded-full bg-emerald-500/25 text-emerald-300 px-2 py-0.5 text-[10px] font-extrabold border border-emerald-500/30">
            {historyComplaints.length}
          </span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : displayedComplaints.length === 0 ? (
        <div className="rounded-[2rem] border border-white/10 glass-panel p-12 text-center text-slate-400">
          <p className="text-base font-medium text-white">
            {activeTab === 'PENDING' ? 'No pending complaints' : 'No completed complaints in history'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {displayedComplaints.map((item) => (
            <article key={item.id} className="flex flex-col justify-between rounded-3xl border border-white/10 glass-panel p-6 interactive-card">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-cyan-400">{item.ticketNumber || `CMP-#${item.id}`}</span>
                  <span className={`rounded-xl border px-2.5 py-1 text-[11px] font-semibold ${getPriorityBadge(item.priority)}`}>
                    {item.priority}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white">{item.subject}</h3>
                <p className="text-sm text-slate-300 line-clamp-3 leading-relaxed">{item.description}</p>

                <div className="pt-1 flex flex-wrap gap-2">
                  <span className="rounded-lg bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-300 border border-white/10">
                    {item.categoryName || 'General Maintenance'}
                  </span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 space-y-3 text-xs text-slate-400">
                <div className="flex justify-between">
                  <span>Resident</span>
                  <span className="font-medium text-slate-200">{item.residentName || `Resident #${item.residentId}`}</span>
                </div>

                <div className="flex justify-between items-center gap-2">
                  <span>Technician</span>
                  <span className={`font-medium truncate max-w-[190px] ${item.assignedStaffName ? 'text-cyan-300' : 'text-amber-300'}`}>
                    {item.assignedStaffName || 'Unassigned'}
                  </span>
                </div>

                {/* Society Admin Staff Assignment & Reassignment Controls */}
                {role === 'ADMIN' && activeTab === 'PENDING' && (
                  <div className="pt-2 border-t border-white/5 space-y-2">
                    {assigningId === item.id ? (
                      <div className="flex gap-2 items-center">
                        <select
                          className="flex-1 rounded-xl border border-white/10 bg-slate-950 px-3 py-1.5 text-xs text-white outline-none"
                          value={selectedStaffId}
                          onChange={(e) => setSelectedStaffId(Number(e.target.value))}
                        >
                          <option value={0}>Unassigned</option>
                          {staffList.map(staff => (
                            <option key={staff.id} value={staff.id}>
                              {staff.fullName} ({staff.specialization || 'General'}) {staff.workStatus && staff.workStatus !== 'AVAILABLE' ? `[${staff.workStatus}]` : ''}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleAssignStaff(item.id)}
                          className="rounded-xl bg-purple-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-purple-400"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setAssigningId(null)}
                          className="text-slate-400 hover:text-white p-1"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setAssigningId(item.id); setSelectedStaffId(item.assignedStaffId || 0); }}
                        className="w-full rounded-xl border border-purple-500/30 bg-purple-500/10 py-1.5 text-xs font-bold text-purple-300 hover:bg-purple-500/20 inline-flex items-center justify-center gap-1.5"
                      >
                        <UserCog className="h-3.5 w-3.5" />
                        <span>{item.assignedStaffName ? 'Reassign Technician' : 'Assign Technician'}</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Status Workflow Selector + Mark Done */}
                <div className="flex justify-between items-center pt-2 gap-2">
                  <span>Status</span>
                  <div className="flex items-center gap-2">
                    {role === 'ADMIN' || role === 'STAFF' ? (
                      <>
                        <select
                          value={item.status}
                          onChange={(e) => handleStatusChange(item.id, e.target.value)}
                          className={`rounded-xl border px-3 py-1 text-xs font-semibold outline-none cursor-pointer bg-slate-950 ${getStatusBadge(item.status)}`}
                        >
                          <option value="OPEN">OPEN</option>
                          <option value="IN_PROGRESS">IN_PROGRESS</option>
                          <option value="RESOLVED">RESOLVED</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                        {activeTab === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(item.id, 'RESOLVED')}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition"
                            title="Mark work done and move to History"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Done</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <span className={`rounded-xl border px-3 py-1 text-xs font-semibold ${getStatusBadge(item.status)}`}>
                        {item.status}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Raise Complaint Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-[2rem] border border-cyan-500/30 bg-slate-900 p-6 space-y-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold text-white">Raise Complaint</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white p-1">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1">Subject</label>
                <input
                  required
                  className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400 text-sm"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Subject"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400 text-sm"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the issue"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs uppercase tracking-wider text-slate-400">Priority</label>
                    <span className="text-[10px] font-medium text-cyan-400">Auto</span>
                  </div>
                  <select
                    className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400 text-sm"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as ComplaintPriority })}
                  >
                    <option value="MEDIUM">Auto</option>
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1">Category</label>
                  <select
                    className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400 text-sm"
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}
                  >
                    <option value={1}>Plumbing Services</option>
                    <option value={2}>Electrical Maintenance</option>
                    <option value={3}>Elevator / Lift</option>
                    <option value={4}>Cleanliness &amp; Waste</option>
                    <option value={5}>Security &amp; Access</option>
                    <option value={6}>General Maintenance</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs uppercase tracking-wider text-slate-400">Technician (Optional)</label>
                  <span className="text-[10px] font-medium text-emerald-400">Auto-assigns free specialist</span>
                </div>
                <select
                  className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400 text-sm"
                  value={form.assignedStaffId || 0}
                  onChange={(e) => setForm({ ...form, assignedStaffId: Number(e.target.value) })}
                >
                  <option value={0}>Auto-Assign (Free Matching Staff)</option>
                  {staffList.map((staff) => (
                    <option key={staff.id} value={staff.id}>
                      {staff.fullName} — {staff.specialization || 'Staff'} [{staff.workStatus || 'AVAILABLE'}]
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 rounded-2xl border border-white/10 bg-white/5 py-3 font-semibold text-slate-300 hover:bg-white/10 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-2xl bg-cyan-400 py-3 font-bold text-slate-950 hover:bg-cyan-300 text-xs shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Complaint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
