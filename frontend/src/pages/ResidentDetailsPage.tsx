import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { residentApi } from '@/services';
import type { ResidentResponse } from '@/types/society';
import { TopBar } from '@/components/layout/TopBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useRole } from '@/context/RoleContext';

export function ResidentDetailsPage() {
  const { residentId } = useParams();
  const { role } = useRole();
  const isAdmin = role === 'ADMIN';

  const [resident, setResident] = useState<ResidentResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!residentId) return;
    residentApi.getResident(Number(residentId))
      .then(setResident)
      .finally(() => setLoading(false));
  }, [residentId]);

  if (loading) return <LoadingSpinner />;

  return (
    <section className="space-y-6">
      <TopBar title="Resident Profile" />

      {resident ? (
        <article className="rounded-[2rem] border border-white/10 bg-slate-900/70 p-6 md:p-8 shadow-2xl backdrop-blur-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-500 font-mono">Resident #{resident.id}</span>
                {resident.username && (
                  <span className="text-xs text-cyan-300 font-mono font-bold bg-cyan-500/15 px-2.5 py-0.5 rounded-full border border-cyan-500/30">
                    @{resident.username}
                  </span>
                )}
              </div>
              <h2 className="text-3xl font-bold text-white tracking-tight mt-1">
                {resident.fullName}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                {resident.email} • {resident.phoneNumber}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-bold text-cyan-300">
                {resident.buildingName}
              </span>
              <span className="inline-flex rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-bold text-purple-300">
                Flat {resident.flatNumber}
              </span>
              <span className="inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">
                {resident.residentStatus}
              </span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Field label="Username" value={resident.username ? `@${resident.username}` : 'N/A'} />
            <Field label="Building" value={resident.buildingName} />
            <Field label="Flat" value={`Flat ${resident.flatNumber}`} />
            <Field label="Occupancy" value={resident.occupancyType} />
            <Field label="Status" value={resident.residentStatus} />
            <Field label="Email" value={resident.email} />
            <Field label="Phone" value={resident.phoneNumber} />
            <Field label="Gender" value={resident.gender || 'Not specified'} />
            <Field label="Date of Birth" value={resident.dateOfBirth || 'Not specified'} />
            <Field label="Blood Group" value={resident.bloodGroup || 'Not specified'} />
            <Field label="Occupation" value={resident.occupation || 'Not specified'} />
            <Field label="Government ID" value={resident.governmentIdNumber || 'Not specified'} />
            <Field label="Move-in Date" value={resident.moveInDate || 'Not specified'} />
            <Field label="Emergency Contact" value={resident.emergencyContactName ? `${resident.emergencyContactName} (${resident.emergencyContactPhone || 'No phone'})` : 'Not specified'} />
          </div>

          <div className="flex items-center gap-3 pt-6 border-t border-white/10">
            {isAdmin && (
              <Link
                className="rounded-2xl bg-cyan-400 px-6 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-300 transition-all shadow-md shadow-cyan-400/20"
                to={`/residents/${resident.id}/edit`}
              >
                Edit Profile
              </Link>
            )}
            <Link
              className="rounded-2xl border border-white/10 bg-slate-800/80 px-5 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700/80 transition-all"
              to="/residents"
            >
              ← Back
            </Link>
          </div>
        </article>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-8 text-center text-slate-400">
          Resident not found.
        </div>
      )}
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
      <div className="text-[10px] uppercase tracking-widest text-slate-400">
        {label}
      </div>
      <p className="mt-1 text-sm font-semibold text-white break-words">{value || 'N/A'}</p>
    </div>
  );
}