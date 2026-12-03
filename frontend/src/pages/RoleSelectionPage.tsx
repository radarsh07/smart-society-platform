import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useRole, UserRole } from '@/context/RoleContext';
import { httpClient } from '@/services/httpClient';

export function RoleSelectionPage() {
  const { login } = useRole();
  const navigate = useNavigate();

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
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
    },
    {
      role: 'RESIDENT' as UserRole,
      title: 'Resident',
      defaultUser: '',
      defaultPass: '',
      isResident: true,
      badge: 'Resident',
    },
    {
      role: 'GUARD' as UserRole,
      title: 'Security Desk',
      defaultUser: 'guard',
      defaultPass: 'guard123',
      badge: 'Security',
    },
    {
      role: 'STAFF' as UserRole,
      title: 'Maintenance Staff',
      defaultUser: 'staff',
      defaultPass: 'staff123',
      badge: 'Staff',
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

  return (
    <div className="min-h-screen bg-[#060b16] text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-12">
      <div className="max-w-4xl mx-auto w-full my-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Smart Society
          </h1>
          <p className="text-sm text-slate-400">
            Residential &amp; Community Management
          </p>
        </div>

        <div className="grid md:grid-cols-12 gap-6 items-start">
          {/* Mobile Role Tabs */}
          <div className="md:hidden space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Portal
            </span>
            <div className="grid grid-cols-4 gap-2">
              {portalOptions.map((portal) => {
                const isSelected = selectedRole === portal.role;
                return (
                  <button
                    key={portal.role}
                    type="button"
                    onClick={() => handleSelectPortal(portal)}
                    className={`py-2.5 px-2 rounded-xl border text-center text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                        : 'border-white/10 bg-slate-900/60 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className="truncate block">{portal.badge}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop Portal Selector */}
          <div className="hidden md:block md:col-span-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
              Portal
            </h2>
            <div className="space-y-2.5">
              {portalOptions.map((portal) => {
                const isSelected = selectedRole === portal.role;
                return (
                  <button
                    key={portal.role}
                    type="button"
                    onClick={() => handleSelectPortal(portal)}
                    className={`w-full text-left px-4 py-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-cyan-400 bg-slate-900 text-white ring-1 ring-cyan-400/50'
                        : 'border-white/10 bg-slate-900/40 text-slate-300 hover:bg-slate-900/70 hover:border-white/20'
                    }`}
                  >
                    <span className="text-sm font-semibold">{portal.title}</span>
                    <span
                      className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
                        isSelected
                          ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                          : 'bg-white/5 text-slate-400 border-white/10'
                      }`}
                    >
                      {portal.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sign In Card */}
          <div className="md:col-span-7">
            <div className="rounded-3xl border border-white/10 bg-slate-900/75 p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
              <div className="border-b border-white/10 pb-4">
                <h2 className="text-xl font-bold text-white">Sign In</h2>
              </div>

              {errorMessage && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs font-medium text-rose-300">
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Username
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all"
                    placeholder="Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-cyan-400 hover:bg-cyan-300 py-3.5 text-sm font-bold text-slate-950 transition-colors disabled:opacity-50"
                >
                  {loading
                    ? (slowWakeup ? 'Connecting to server...' : 'Signing in...')
                    : 'Sign In'}
                </button>

                <div className="text-center pt-3 border-t border-white/10">
                  <span className="text-xs text-slate-400">
                    New resident?{' '}
                    <Link to="/register" className="text-cyan-400 font-semibold hover:underline">
                      Register
                    </Link>
                  </span>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      <footer className="mt-8 text-center text-xs text-slate-600">
        Smart Society Platform
      </footer>
    </div>
  );
}
