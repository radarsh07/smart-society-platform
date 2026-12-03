import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Building2,
  ShieldCheck,
  Home,
  ScanLine,
  Wrench,
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { useRole, UserRole } from '@/context/RoleContext';
import { httpClient } from '@/services/httpClient';

export function RoleSelectionPage() {
  const { login } = useRole();
  const navigate = useNavigate();

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>('ADMIN');
  const [loading, setLoading] = useState(false);
  const [slowWakeup, setSlowWakeup] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const baseUrl = (httpClient.defaults.baseURL || '').replace(/\/api\/?$/, '');
    if (baseUrl) {
      fetch(`${baseUrl}/health`, { mode: 'no-cors' }).catch(() => {});
    }
  }, []);

  const defaultPaths: Record<UserRole, string> = {
    ADMIN: '/dashboard/admin',
    RESIDENT: '/dashboard/resident',
    GUARD: '/dashboard/guard',
    STAFF: '/dashboard/staff',
  };

  const portalOptions = [
    {
      role: 'ADMIN' as UserRole,
      title: 'Society Admin',
      defaultUser: 'admin',
      defaultPass: 'admin123',
      badge: 'Admin',
      icon: ShieldCheck,
      accent: 'text-purple-400 bg-purple-500/15 border-purple-500/30',
      activeRing: 'border-purple-400/70 bg-purple-950/20 shadow-[0_0_25px_-8px_rgba(168,85,247,0.45)]',
    },
    {
      role: 'RESIDENT' as UserRole,
      title: 'Resident',
      defaultUser: '',
      defaultPass: '',
      isResident: true,
      badge: 'Resident',
      icon: Home,
      accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
      activeRing: 'border-emerald-400/70 bg-emerald-950/20 shadow-[0_0_25px_-8px_rgba(16,185,129,0.45)]',
    },
    {
      role: 'GUARD' as UserRole,
      title: 'Security Desk',
      defaultUser: 'guard',
      defaultPass: 'guard123',
      badge: 'Security',
      icon: ScanLine,
      accent: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
      activeRing: 'border-amber-400/70 bg-amber-950/20 shadow-[0_0_25px_-8px_rgba(245,158,11,0.45)]',
    },
    {
      role: 'STAFF' as UserRole,
      title: 'Maintenance Staff',
      defaultUser: 'staff',
      defaultPass: 'staff123',
      badge: 'Staff',
      icon: Wrench,
      accent: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/30',
      activeRing: 'border-cyan-400/70 bg-cyan-950/20 shadow-[0_0_25px_-8px_rgba(34,211,238,0.45)]',
    },
  ];

  const handleSelectPortal = (portal: typeof portalOptions[0]) => {
    setSelectedRole(portal.role);
    setErrorMessage('');
    if (portal.isResident) {
      setUsername('');
      setPassword('');
    } else {
      setUsername(portal.defaultUser);
      setPassword(portal.defaultPass);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMessage('Please enter both username and password.');
      return;
    }

    setLoading(true);
    setSlowWakeup(false);
    setErrorMessage('');
    const wakeupTimer = window.setTimeout(() => setSlowWakeup(true), 4000);

    try {
      const authenticatedRole = await login(username, password);
      const targetPath = defaultPaths[authenticatedRole] || '/dashboard/admin';
      navigate(targetPath);
    } catch (err: any) {
      if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
        setErrorMessage('Server is waking up. Please wait a few seconds and try again.');
      } else if (!err.response) {
        setErrorMessage('Unable to reach server. Please verify the backend service.');
      } else {
        const msg = err?.response?.data?.message || 'Invalid username or password.';
        setErrorMessage(msg);
      }
    } finally {
      window.clearTimeout(wakeupTimer);
      setLoading(false);
      setSlowWakeup(false);
    }
  };

  const activePortal = portalOptions.find((p) => p.role === selectedRole) || portalOptions[0];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050914] bg-grid-subtle text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-10">
      {/* Ambient lighting */}
      <div className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-purple-500/10 blur-[120px]" />

      <div className="relative z-10 max-w-4xl mx-auto w-full my-auto space-y-8 animate-fade-up">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/20 to-blue-600/20 text-cyan-300 shadow-lg shadow-cyan-500/15">
            <Building2 className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Smart Society
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Residential &amp; Community Management
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-12 gap-6 items-stretch">
          {/* Mobile Role Tabs */}
          <div className="md:hidden space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Portal
            </span>
            <div className="grid grid-cols-4 gap-2">
              {portalOptions.map((portal) => {
                const isSelected = selectedRole === portal.role;
                const Icon = portal.icon;
                return (
                  <button
                    key={portal.role}
                    type="button"
                    onClick={() => handleSelectPortal(portal)}
                    className={`py-2.5 px-2 rounded-xl border flex flex-col items-center gap-1 text-[11px] font-semibold transition-all ${
                      isSelected
                        ? `${portal.activeRing} text-white`
                        : 'border-white/10 bg-slate-900/60 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="truncate">{portal.badge}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop Portal Selector */}
          <div className="hidden md:flex md:col-span-5 flex-col justify-between space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Select Portal
                </h2>
                <span className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Online
                </span>
              </div>

              <div className="space-y-2.5">
                {portalOptions.map((portal) => {
                  const isSelected = selectedRole === portal.role;
                  const Icon = portal.icon;
                  return (
                    <button
                      key={portal.role}
                      type="button"
                      onClick={() => handleSelectPortal(portal)}
                      className={`group w-full text-left px-4 py-3.5 rounded-2xl border transition-all duration-200 flex items-center justify-between ${
                        isSelected
                          ? `${portal.activeRing} text-white`
                          : 'border-white/10 bg-slate-900/50 text-slate-300 hover:bg-slate-900/90 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <div className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-transform group-hover:scale-105 ${portal.accent}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="text-sm font-semibold">{portal.title}</span>
                      </div>

                      {isSelected ? (
                        <CheckCircle2 className="h-4 w-4 text-cyan-300" />
                      ) : (
                        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full border bg-white/5 text-slate-400 border-white/10">
                          {portal.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/40 px-4 py-3 flex items-center justify-between">
              <span className="text-xs text-slate-400">New resident?</span>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                Register <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Sign In Card */}
          <div className="md:col-span-7">
            <div className="h-full rounded-3xl border border-white/10 glass-panel p-6 sm:p-8 space-y-6 flex flex-col justify-between">
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${activePortal.accent}`}>
                      <activePortal.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white leading-tight">Sign In</h2>
                      <p className="text-xs text-slate-400">{activePortal.title}</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                    {activePortal.badge}
                  </span>
                </div>

                {errorMessage && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-3 text-xs font-medium text-rose-300">
                    {errorMessage}
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      Username
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                      <input
                        type="text"
                        className="w-full rounded-xl border border-white/10 bg-slate-950/90 pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/60 transition-all"
                        placeholder="Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        className="w-full rounded-xl border border-white/10 bg-slate-950/90 pl-10 pr-11 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/60 transition-all"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-white transition"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 py-3.5 text-sm font-bold text-slate-950 transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.99]"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{slowWakeup ? 'Connecting to server...' : 'Signing in...'}</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              </div>

              <div className="md:hidden text-center pt-3 border-t border-white/10">
                <span className="text-xs text-slate-400">
                  New resident?{' '}
                  <Link to="/register" className="text-emerald-400 font-semibold hover:underline">
                    Register
                  </Link>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer className="relative z-10 mt-8 text-center text-xs text-slate-600">
        Smart Society Platform
      </footer>
    </div>
  );
}
