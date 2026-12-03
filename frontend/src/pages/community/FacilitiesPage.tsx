import { useEffect, useMemo, useState } from 'react';
import {
  Landmark,
  Waves,
  Dumbbell,
  Trophy,
  Plus,
  Clock,
  Calendar,
  User,
  Lock,
  Sparkles,
  X,
  Trash2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { facilityApi } from '@/services/communityApi';
import type { FacilityBooking } from '@/types/community';
import { TopBar } from '@/components/layout/TopBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useToast } from '@/hooks/useToast';
import { useRole } from '@/context/RoleContext';

interface FacilityMeta {
  id: number;
  name: string;
  capacity: number;
  fee: number;
  maxHours: number;
  desc: string;
  icon: LucideIcon;
  accent: string;
}

const PREDEFINED_FACILITIES: FacilityMeta[] = [
  {
    id: 1,
    name: 'Clubhouse',
    capacity: 100,
    fee: 1000,
    maxHours: 6,
    desc: 'Air-conditioned hall with audio system & party seating.',
    icon: Landmark,
    accent: 'text-purple-300 bg-purple-500/15 border-purple-500/30',
  },
  {
    id: 2,
    name: 'Swimming Pool',
    capacity: 25,
    fee: 200,
    maxHours: 3,
    desc: 'Olympic-size pool with safety guard & sun loungers.',
    icon: Waves,
    accent: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30',
  },
  {
    id: 3,
    name: 'Community Gymnasium',
    capacity: 30,
    fee: 0,
    maxHours: 2,
    desc: 'Equipped weights & cardio fitness station.',
    icon: Dumbbell,
    accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
  },
  {
    id: 4,
    name: 'Tennis & Badminton Court',
    capacity: 10,
    fee: 150,
    maxHours: 3,
    desc: 'Synthetic turf court with floodlights.',
    icon: Trophy,
    accent: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
  },
];

const OPERATING_HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 6 AM (6) .. 10 PM (22)

function parseServerUtc(iso?: string): Date | null {
  if (!iso) return null;
  const hasZone = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(iso);
  const d = new Date(hasZone ? iso : `${iso}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toLocalDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function makeLocalDateAtHour(dateStr: string, hour: number): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hour, 0, 0, 0);
}

function toServerUtcIso(localDate: Date): string {
  return localDate.toISOString().slice(0, 19);
}

function formatHourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${suffix}`;
}

function formatTimeShort(d: Date): string {
  return formatHourLabel(d.getHours());
}

function formatDateHeading(d: Date): string {
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function FacilitiesPage() {
  const { user, role } = useRole();
  const { pushToast } = useToast();

  const [bookings, setBookings] = useState<FacilityBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [filterFacilityId, setFilterFacilityId] = useState<number | 'ALL'>('ALL');

  const todayStr = toLocalDateInput(new Date());
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowStr = toLocalDateInput(tomorrowDate);

  const [selectedFacilityId, setSelectedFacilityId] = useState<number>(1);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [durationHours, setDurationHours] = useState<number>(1);
  const [selectedStartHour, setSelectedStartHour] = useState<number | null>(null);
  const [notes, setNotes] = useState<string>('');

  const loadBookings = async () => {
    setLoading(true);
    try {
      const res = await facilityApi.getBookings(0, 100);
      const raw = res.data?.content || [];
      const nowMs = Date.now();
      const activeOnly = raw.filter((b) => {
        if ((b.status || '').toUpperCase() === 'CANCELLED') return false;
        const start = parseServerUtc(b.startTime);
        const end = parseServerUtc(b.endTime);
        if (!end) return true;
        if (start && end.getTime() <= start.getTime()) return false;
        return end.getTime() > nowMs;
      });
      setBookings(activeOnly);
    } catch {
      pushToast({ type: 'error', title: 'Failed to load bookings', description: 'Check server connection.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  // Automatically remove expired bookings from UI as time passes
  useEffect(() => {
    const timer = window.setInterval(() => {
      const nowMs = Date.now();
      setBookings((prev) =>
        prev.filter((b) => {
          const end = parseServerUtc(b.endTime);
          return end ? end.getTime() > nowMs : true;
        })
      );
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const selectedFacility =
    PREDEFINED_FACILITIES.find((f) => f.id === selectedFacilityId) || PREDEFINED_FACILITIES[0];

  const facilityBookingsForModal = useMemo(
    () => bookings.filter((b) => b.facilityId === selectedFacilityId),
    [bookings, selectedFacilityId]
  );

  // Determine booking conflicting with a specific 1-hour block [hour, hour + 1)
  const getConflictingBookingForHour = (hour: number): FacilityBooking | undefined => {
    const blockStart = makeLocalDateAtHour(selectedDate, hour).getTime();
    const blockEnd = makeLocalDateAtHour(selectedDate, hour + 1).getTime();
    return facilityBookingsForModal.find((b) => {
      const bStart = parseServerUtc(b.startTime)?.getTime();
      const bEnd = parseServerUtc(b.endTime)?.getTime();
      if (!bStart || !bEnd) return false;
      return bStart < blockEnd && bEnd > blockStart;
    });
  };

  const isStartHourValid = (startHour: number, dur: number): boolean => {
    if (startHour + dur > 23) return false;
    const nowMs = Date.now();
    const startMs = makeLocalDateAtHour(selectedDate, startHour).getTime();
    if (startMs <= nowMs) return false;
    for (let h = startHour; h < startHour + dur; h++) {
      if (getConflictingBookingForHour(h)) return false;
    }
    return true;
  };

  const nextAvailableStartHour = useMemo(() => {
    for (const h of OPERATING_HOURS) {
      if (isStartHourValid(h, durationHours)) return h;
    }
    return null;
  }, [selectedFacilityId, selectedDate, durationHours, bookings]);

  // Auto-assign the next free whole-hour slot whenever facility, date, duration, or bookings change
  useEffect(() => {
    if (selectedStartHour === null || !isStartHourValid(selectedStartHour, durationHours)) {
      setSelectedStartHour(nextAvailableStartHour);
    }
  }, [selectedFacilityId, selectedDate, durationHours, bookings]);

  const openModalForFacility = (facId: number) => {
    const fac = PREDEFINED_FACILITIES.find((f) => f.id === facId) || PREDEFINED_FACILITIES[0];
    setSelectedFacilityId(facId);
    setSelectedDate(todayStr);
    const defaultDur = Math.min(durationHours, fac.maxHours);
    setDurationHours(defaultDur);
    setSelectedStartHour(null);
    setShowModal(true);
  };

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStartHour === null || !isStartHourValid(selectedStartHour, durationHours)) {
      pushToast({ type: 'error', title: 'Slot Unavailable', description: 'Please choose an open time slot.' });
      return;
    }

    const startLocal = makeLocalDateAtHour(selectedDate, selectedStartHour);
    const endLocal = makeLocalDateAtHour(selectedDate, selectedStartHour + durationHours);

    setSubmitting(true);
    try {
      await facilityApi.createBooking({
        facilityId: selectedFacilityId,
        residentId: user?.id || 1,
        startTime: toServerUtcIso(startLocal),
        endTime: toServerUtcIso(endLocal),
        notes: notes.trim() || undefined,
      });
      pushToast({
        type: 'success',
        title: 'Slot Reserved',
        description: `${selectedFacility.name} • ${formatDateHeading(startLocal)} (${formatHourLabel(selectedStartHour)} – ${formatHourLabel(selectedStartHour + durationHours)})`,
      });
      setShowModal(false);
      setNotes('');
      await loadBookings();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Time slot is already booked or unavailable.';
      pushToast({ type: 'error', title: 'Booking Unavailable', description: msg });
      await loadBookings();
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async (id: number) => {
    setCancellingId(id);
    try {
      await facilityApi.cancelBooking(id);
      setBookings((prev) => prev.filter((b) => b.id !== id));
      pushToast({ type: 'success', title: 'Booking Cancelled' });
    } catch (err: any) {
      const rawMsg = String(err?.response?.data?.message || '');
      const friendlyMsg = rawMsg.includes('No static resource')
        ? 'Backend on Render needs redeploy to activate the Cancel endpoint.'
        : rawMsg || 'Unable to cancel booking.';
      pushToast({
        type: 'error',
        title: 'Cancel Failed',
        description: friendlyMsg,
      });
    } finally {
      setCancellingId(null);
    }
  };

  const visibleBookings = useMemo(() => {
    const filtered =
      filterFacilityId === 'ALL'
        ? bookings
        : bookings.filter((b) => b.facilityId === filterFacilityId);
    return [...filtered].sort((a, b) => {
      const aMs = parseServerUtc(a.startTime)?.getTime() || 0;
      const bMs = parseServerUtc(b.startTime)?.getTime() || 0;
      return aMs - bMs;
    });
  }, [bookings, filterFacilityId]);

  const durationOptions = Array.from({ length: selectedFacility.maxHours }, (_, i) => i + 1);
  const totalFee = selectedFacility.fee * durationHours;

  return (
    <section className="space-y-6 animate-fade-up">
      <TopBar
        title="Facilities"
        action={
          <button
            onClick={() => openModalForFacility(selectedFacilityId)}
            className="inline-flex items-center gap-2 rounded-2xl bg-cyan-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-300 transition shadow-lg shadow-cyan-500/20"
          >
            <Plus className="h-4 w-4" />
            <span>Book Facility</span>
          </button>
        }
      />

      {/* Facilities Catalog with Live Occupancy */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PREDEFINED_FACILITIES.map((fac) => {
          const Icon = fac.icon;
          const nowMs = Date.now();
          const facBookings = bookings.filter((b) => b.facilityId === fac.id);
          const currentBooking = facBookings.find((b) => {
            const s = parseServerUtc(b.startTime)?.getTime() || 0;
            const e = parseServerUtc(b.endTime)?.getTime() || 0;
            return s <= nowMs && e > nowMs;
          });

          return (
            <article
              key={fac.id}
              onClick={() => openModalForFacility(fac.id)}
              className="group cursor-pointer rounded-3xl border border-white/10 glass-panel p-5 interactive-card hover:border-cyan-400/50 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl border ${fac.accent}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  {currentBooking ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold text-rose-300">
                      <Lock className="h-3 w-3" />
                      Booked Now
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      Available
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {fac.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{fac.desc}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-between items-center text-xs">
                <span className="text-slate-400">
                  {facBookings.length > 0 ? `${facBookings.length} upcoming` : `Cap ${fac.capacity}`}
                </span>
                <span className="font-bold text-cyan-300 font-mono">
                  {fac.fee === 0 ? 'Free' : `₹${fac.fee}/hr`}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      {/* Upcoming Reservations */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">Upcoming Reservations</h2>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFilterFacilityId('ALL')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                filterFacilityId === 'ALL'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'border border-white/10 bg-slate-900/60 text-slate-400 hover:text-white'
              }`}
            >
              All ({bookings.length})
            </button>
            {PREDEFINED_FACILITIES.map((f) => {
              const count = bookings.filter((b) => b.facilityId === f.id).length;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterFacilityId(f.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    filterFacilityId === f.id
                      ? 'bg-cyan-400 text-slate-950'
                      : 'border border-white/10 bg-slate-900/60 text-slate-400 hover:text-white'
                  }`}
                >
                  {f.name.split(' ')[0]} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : visibleBookings.length === 0 ? (
          <div className="rounded-[2rem] border border-white/10 glass-panel p-10 text-center text-slate-400">
            <p className="text-sm font-medium text-white">No upcoming reservations</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleBookings.map((b) => {
              const startD = parseServerUtc(b.startTime);
              const endD = parseServerUtc(b.endTime);
              const hrs = startD && endD ? Math.max(1, Math.round((endD.getTime() - startD.getTime()) / 3600000)) : 1;
              const isMine =
                role === 'ADMIN' ||
                (user?.fullName && b.residentName?.toLowerCase() === user.fullName.toLowerCase()) ||
                b.residentId === user?.id;

              return (
                <article key={b.id} className="rounded-3xl border border-white/10 glass-panel p-5 interactive-card flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="font-bold text-white text-base">
                        {b.facilityName || `Facility #${b.facilityId}`}
                      </h4>
                      <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                        {b.status === 'PENDING' ? 'CONFIRMED' : b.status || 'CONFIRMED'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-300">
                      <User className="h-3.5 w-3.5 text-cyan-400" />
                      <span>Booked by <strong className="text-white">{b.residentName || `Resident #${b.residentId}`}</strong></span>
                    </div>

                    <div className="rounded-2xl bg-slate-950/80 border border-white/10 p-3.5 text-xs space-y-1.5">
                      <div className="flex items-center justify-between text-slate-300">
                        <span className="inline-flex items-center gap-1.5 text-slate-400">
                          <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                          {startD ? formatDateHeading(startD) : 'N/A'}
                        </span>
                        <span className="rounded-md bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-300">
                          {hrs} {hrs === 1 ? 'hr' : 'hrs'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-white font-semibold pt-1">
                        <Clock className="h-3.5 w-3.5 text-emerald-400" />
                        <span>
                          {startD && endD ? `${formatTimeShort(startD)} – ${formatTimeShort(endD)}` : 'N/A'}
                        </span>
                      </div>
                      {b.notes && <p className="text-[11px] text-slate-400 pt-1">{b.notes}</p>}
                    </div>
                  </div>

                  {isMine && (
                    <button
                      type="button"
                      disabled={cancellingId === b.id}
                      onClick={() => handleCancelBooking(b.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 py-2 text-xs font-semibold text-rose-300 transition disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{cancellingId === b.id ? 'Cancelling...' : 'Cancel Booking'}</span>
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Smart Hourly Booking Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-2xl rounded-[2rem] border border-cyan-500/30 bg-slate-900 p-6 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold text-white">Reserve Facility Slot</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white p-1">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleBooking} className="space-y-5">
              {/* Facility Pills */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Facility
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PREDEFINED_FACILITIES.map((f) => {
                    const active = f.id === selectedFacilityId;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setSelectedFacilityId(f.id);
                          setDurationHours((d) => Math.min(d, f.maxHours));
                          setSelectedStartHour(null);
                        }}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-cyan-400 bg-cyan-500/15 text-white'
                            : 'border-white/10 bg-slate-950/70 text-slate-400 hover:text-white'
                        }`}
                      >
                        <p className="text-xs font-bold truncate">{f.name}</p>
                        <p className="text-[10px] font-mono text-cyan-300 mt-0.5">
                          {f.fee === 0 ? 'Free' : `₹${f.fee}/hr`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Date + Whole Hour Duration */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Date</label>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => { setSelectedDate(todayStr); setSelectedStartHour(null); }}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${selectedDate === todayStr ? 'bg-cyan-400 text-slate-950' : 'bg-white/5 text-slate-400'}`}
                      >
                        Today
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSelectedDate(tomorrowStr); setSelectedStartHour(null); }}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${selectedDate === tomorrowStr ? 'bg-cyan-400 text-slate-950' : 'bg-white/5 text-slate-400'}`}
                      >
                        Tomorrow
                      </button>
                    </div>
                  </div>
                  <input
                    type="date"
                    min={todayStr}
                    required
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setSelectedStartHour(null);
                    }}
                    className="w-full rounded-xl border border-white/10 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Duration (Hours)
                  </label>
                  <div className="flex gap-2">
                    {durationOptions.map((hrs) => (
                      <button
                        key={hrs}
                        type="button"
                        onClick={() => {
                          setDurationHours(hrs);
                          setSelectedStartHour(null);
                        }}
                        className={`flex-1 rounded-xl border py-2.5 text-xs font-bold transition ${
                          durationHours === hrs
                            ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                            : 'border-white/10 bg-slate-950 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {hrs} {hrs === 1 ? 'hr' : 'hrs'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Hourly Slot Picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Start Time
                  </label>
                  <div className="flex items-center gap-3 text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-cyan-400" /> Selected
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-rose-400" /> Booked
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {OPERATING_HOURS.map((hour) => {
                    const conflict = getConflictingBookingForHour(hour);
                    const nowMs = Date.now();
                    const isPast = makeLocalDateAtHour(selectedDate, hour).getTime() <= nowMs;
                    const validStart = isStartHourValid(hour, durationHours);
                    const isInSelectedRange =
                      selectedStartHour !== null &&
                      hour >= selectedStartHour &&
                      hour < selectedStartHour + durationHours;
                    const isAutoPick = hour === nextAvailableStartHour && selectedStartHour === nextAvailableStartHour;

                    return (
                      <button
                        key={hour}
                        type="button"
                        disabled={!validStart && !isInSelectedRange}
                        onClick={() => {
                          if (validStart) setSelectedStartHour(hour);
                        }}
                        title={
                          conflict
                            ? `Booked by ${conflict.residentName || 'Resident'}`
                            : isPast
                            ? 'Time passed'
                            : !validStart
                            ? `Needs ${durationHours} free consecutive hours`
                            : `Select ${formatHourLabel(hour)}`
                        }
                        className={`relative rounded-xl border px-2 py-2.5 text-center transition ${
                          isInSelectedRange
                            ? 'border-cyan-400 bg-cyan-500/25 text-white ring-1 ring-cyan-400/60'
                            : conflict
                            ? 'border-rose-500/30 bg-rose-950/35 text-rose-300/80 cursor-not-allowed'
                            : isPast || !validStart
                            ? 'border-white/5 bg-slate-950/40 text-slate-600 cursor-not-allowed'
                            : 'border-white/10 bg-slate-950/90 text-slate-200 hover:border-cyan-400/50 hover:text-white'
                        }`}
                      >
                        <div className="text-xs font-mono font-bold">{formatHourLabel(hour)}</div>
                        {conflict ? (
                          <div className="text-[9px] text-rose-300 truncate mt-0.5">
                            {conflict.residentName?.split(' ')[0] || 'Booked'}
                          </div>
                        ) : isAutoPick ? (
                          <div className="inline-flex items-center gap-0.5 text-[9px] font-bold text-cyan-300 mt-0.5">
                            <Sparkles className="h-2.5 w-2.5" /> Auto
                          </div>
                        ) : isPast ? (
                          <div className="text-[9px] text-slate-600 mt-0.5">Passed</div>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Summary Bar */}
              <div className="rounded-2xl border border-white/10 bg-slate-950/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                {selectedStartHour !== null ? (
                  <>
                    <div>
                      <p className="text-xs font-bold text-white">
                        {selectedFacility.name} • {formatHourLabel(selectedStartHour)} – {formatHourLabel(selectedStartHour + durationHours)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatDateHeading(makeLocalDateAtHour(selectedDate, selectedStartHour))} • {durationHours} {durationHours === 1 ? 'hour' : 'hours'}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-extrabold text-cyan-300">
                      {totalFee === 0 ? 'Free' : `₹${totalFee.toLocaleString()}`}
                    </span>
                  </>
                ) : (
                  <p className="text-xs text-amber-300 font-semibold">
                    No free {durationHours}-hour slots remaining on this date. Select Tomorrow or reduce hours.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  className="w-full rounded-xl border border-white/10 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Purpose or event note"
                />
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 rounded-2xl border border-white/10 bg-white/5 py-3 text-xs font-semibold text-slate-300 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || selectedStartHour === null}
                  className="flex-1 rounded-2xl bg-cyan-400 py-3 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50 shadow-lg shadow-cyan-500/20"
                >
                  {submitting ? 'Reserving...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
