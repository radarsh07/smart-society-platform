import { useEffect, useState } from 'react';
import { UserPlus, Phone, Mail, X, Wrench } from 'lucide-react';
import { staffApi } from '@/services/communityApi';
import type { Staff } from '@/types/community';
import { TopBar } from '@/components/layout/TopBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useToast } from '@/hooks/useToast';

export function StaffPage() {
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { pushToast } = useToast();

  const [form, setForm] = useState({
    fullName: '',
    specialization: 'Electrician',
    phoneNumber: '',
    email: '',
    workStatus: 'AVAILABLE',
  });

  const loadStaff = async () => {
    setLoading(true);
    try {
      const res = await staffApi.getStaff(0, 100);
      setStaffList(res.data?.content || []);
    } catch {
      pushToast({ type: 'error', title: 'Failed to load staff list', description: 'Check connection.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      pushToast({ type: 'error', title: 'Full name required' });
      return;
    }
    setSubmitting(true);
    try {
      await staffApi.createStaff({
        fullName: form.fullName.trim(),
        specialization: form.specialization,
        phoneNumber: form.phoneNumber.trim(),
        email: form.email.trim() || undefined,
        workStatus: form.workStatus,
      });
      pushToast({ type: 'success', title: 'Staff Added', description: form.fullName.trim() });
      setShowModal(false);
      setForm({ fullName: '', specialization: 'Electrician', phoneNumber: '', email: '', workStatus: 'AVAILABLE' });
      await loadStaff();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Could not register staff member.';
      pushToast({ type: 'error', title: 'Failed to add staff', description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-6 animate-fade-up">
      <TopBar
        title="Staff"
        action={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 rounded-2xl bg-cyan-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-300 transition shadow-lg shadow-cyan-500/20"
          >
            <UserPlus className="h-4 w-4" />
            <span>Add Staff</span>
          </button>
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : staffList.length === 0 ? (
        <div className="rounded-[2rem] border border-white/10 glass-panel p-12 text-center text-slate-400">
          <p className="text-lg font-medium">No staff registered</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {staffList.map((staff) => (
            <article key={staff.id} className="rounded-3xl border border-white/10 glass-panel p-6 interactive-card space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="h-11 w-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-bold text-base">
                  {staff.fullName.charAt(0).toUpperCase()}
                </div>
                <select
                  value={staff.workStatus || 'AVAILABLE'}
                  onChange={async (e) => {
                    const newStatus = e.target.value;
                    try {
                      await staffApi.updateStatus(staff.id, newStatus);
                      setStaffList(prev => prev.map(s => s.id === staff.id ? { ...s, workStatus: newStatus } : s));
                      pushToast({
                        type: 'success',
                        title: 'Status Updated',
                        description: `${staff.fullName} is now ${newStatus}.`
                      });
                    } catch {
                      pushToast({ type: 'error', title: 'Failed to update status' });
                    }
                  }}
                  className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold outline-none cursor-pointer bg-slate-950 ${
                    staff.workStatus === 'AVAILABLE' || staff.workStatus === 'ACTIVE'
                      ? 'border-emerald-500/30 text-emerald-300'
                      : staff.workStatus === 'ON_JOB' || staff.workStatus === 'BUSY'
                      ? 'border-amber-500/30 text-amber-300'
                      : 'border-rose-500/30 text-rose-300'
                  }`}
                >
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="ON_JOB">ON JOB</option>
                  <option value="OFF_DUTY">OFF DUTY</option>
                </select>
              </div>

              <div>
                <h3 className="text-base font-bold text-white">{staff.fullName}</h3>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 mt-0.5">
                  <Wrench className="h-3.5 w-3.5" />
                  <span>{staff.specialization}</span>
                </p>
              </div>

              <div className="space-y-1.5 text-xs text-slate-300 pt-3 border-t border-white/10">
                <p className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-400">
                    <Phone className="h-3.5 w-3.5" /> Phone
                  </span>
                  <span className="font-mono">{staff.phoneNumber || '—'}</span>
                </p>
                {staff.email && (
                  <p className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-slate-400 shrink-0">
                      <Mail className="h-3.5 w-3.5" /> Email
                    </span>
                    <span className="truncate">{staff.email}</span>
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-[2rem] border border-cyan-500/30 bg-slate-900 p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold text-white">Add Staff Member</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1">Full Name *</label>
                <input
                  required
                  className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Full name"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1">Specialization *</label>
                <select
                  className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
                  value={form.specialization}
                  onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                >
                  <option value="Electrician">Electrician</option>
                  <option value="Plumber">Plumber</option>
                  <option value="Elevator Technician">Elevator Technician</option>
                  <option value="Cleaner">Cleaner</option>
                  <option value="Housekeeping">Housekeeping</option>
                  <option value="Gardener">Gardener</option>
                  <option value="Security">Security</option>
                  <option value="General Maintenance">General Maintenance</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1">Phone *</label>
                  <input
                    required
                    className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
                    value={form.phoneNumber}
                    onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                    placeholder="Phone number"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1">Work Status</label>
                  <select
                    className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
                    value={form.workStatus}
                    onChange={(e) => setForm({ ...form, workStatus: e.target.value })}
                  >
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="ON_JOB">ON JOB</option>
                    <option value="OFF_DUTY">OFF DUTY</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1">Email (Optional)</label>
                <input
                  type="email"
                  className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Email address"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 rounded-2xl border border-white/10 bg-white/5 py-3 text-xs font-semibold text-slate-300 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-2xl bg-cyan-400 py-3 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Add Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
