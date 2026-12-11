import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Check, Copy, Eye, EyeOff, KeyRound, Shield, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEV_ADMIN_CODE = 'TRAVELEASE-DEMO-2026';

export default function AdminAuthPage({ mode = 'login' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isAdmin, adminLogin, adminRegister, enterDemoSession } = useAuth();
  const { showToast } = useToast();

  if (isAuthenticated && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const isRegister = mode === 'register';
  const redirectTo = location.state?.from?.pathname || '/admin';

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    adminAccessCode: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyInviteCode = async () => {
    try {
      await navigator.clipboard?.writeText(DEV_ADMIN_CODE);
      setCopiedCode(true);
      showToast({
        type: 'success',
        title: 'Invitation Code Copied',
        description: `${DEV_ADMIN_CODE} copied to clipboard.`,
      });
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setForm((prev) => ({ ...prev, adminAccessCode: DEV_ADMIN_CODE }));
      showToast({
        type: 'info',
        title: 'Invitation Code Filled',
        description: `${DEV_ADMIN_CODE} entered into the form.`,
      });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    if (isRegister && form.name.trim().length < 2) {
      setErrorMsg('Please enter administrator full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setErrorMsg('Please enter a valid work email address.');
      return;
    }
    if (form.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (isRegister && !form.adminAccessCode.trim()) {
      setErrorMsg('Admin Access Code is required to create an administrator account.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInAdmin = isRegister
        ? await adminRegister({
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
            adminAccessCode: form.adminAccessCode.trim(),
          })
        : await adminLogin({
            email: form.email.trim(),
            password: form.password,
          });

      showToast({
        type: 'success',
        title: isRegister ? 'Admin Account Registered' : `Welcome, ${signedInAdmin.name}`,
        description: 'TravelEase operations console unlocked.',
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      // Offer clean Demo fallback notice if server is unreachable and code matches local dev key
      if (err.isNetworkError || err.message.includes('Network') || err.message.includes('Unable to reach')) {
        if (isRegister && form.adminAccessCode.trim() === DEV_ADMIN_CODE) {
          const demoAdmin = enterDemoSession('admin', {
            name: form.name.trim(),
            email: form.email.trim(),
          });
          showToast({
            type: 'info',
            title: `Demo Admin Registered: ${demoAdmin.name}`,
            description: 'Backend offline — launched Admin Console in Demo Mode.',
          });
          navigate('/admin', { replace: true });
          return;
        }
        setErrorMsg(
          'Backend server not reachable. Start Express server or use Demo Admin access below.'
        );
      } else {
        setErrorMsg(err.message || 'Admin authentication failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoAdmin = () => {
    const demoAdmin = enterDemoSession('admin');
    showToast({
      type: 'info',
      title: `Demo Admin: ${demoAdmin.name}`,
      description: 'Entered TravelEase Admin Console in Demo Mode.',
    });
    navigate('/admin', { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ocean-950 px-4 pb-16 pt-28 text-ivory-100">
      <div className="w-full max-w-md rounded-3xl border border-gold-400/35 bg-ocean-900/85 p-8 shadow-glass backdrop-blur-xl">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-300">
          <Shield className="h-4 w-4" />
          TravelEase Admin Portal
        </div>

        <h1 className="mt-2 font-editorial text-4xl font-medium text-white">
          {isRegister ? 'Register Admin' : 'Admin Sign In'}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-ivory-200/75">
          {isRegister
            ? 'Provision a role-protected administrator account using your organization access code.'
            : 'Authenticate with administrator credentials to manage destinations, packages, bookings, and users.'}
        </p>

        {errorMsg && (
          <div role="alert" className="mt-5 rounded-2xl border border-red-400/40 bg-red-950/50 px-4 py-3 text-xs text-red-100">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {isRegister && (
            <div>
              <label htmlFor="admin-name" className="block text-xs font-medium text-ivory-200">
                Administrator Name
              </label>
              <input
                id="admin-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Arjun Malhotra"
                className="mt-1.5 w-full rounded-2xl border border-white/15 bg-ocean-950/60 px-4 py-3 text-sm text-white placeholder:text-ivory-200/40 focus:border-gold-400 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-ivory-200">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="admin@travelease.demo"
              className="mt-1.5 w-full rounded-2xl border border-white/15 bg-ocean-950/60 px-4 py-3 text-sm text-white placeholder:text-ivory-200/40 focus:border-gold-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-ivory-200">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full rounded-2xl border border-white/15 bg-ocean-950/60 px-4 py-3 pr-11 text-sm text-white placeholder:text-ivory-200/40 focus:border-gold-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ivory-200/60 hover:text-gold-300"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {isRegister && (
            <div>
              <div className="mb-2 rounded-2xl border border-gold-400/30 bg-ocean-950/65 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-300">
                      Demo Admin Invitation Code
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-white">
                      {DEV_ADMIN_CODE}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyInviteCode}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gold-400/40 bg-ocean-900 px-2.5 py-1 text-[11px] font-semibold text-gold-300 transition hover:bg-gold-400 hover:text-ocean-950"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedCode ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1.5 text-[10px] uppercase tracking-[0.14em] text-ivory-200/65">
                  For Academic Demonstration Only
                </p>
              </div>
              <label htmlFor="admin-code" className="block text-xs font-medium text-ivory-200">
                Admin Access Code
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-code"
                  type="text"
                  required
                  value={form.adminAccessCode}
                  onChange={(e) => setForm({ ...form, adminAccessCode: e.target.value })}
                  placeholder={DEV_ADMIN_CODE}
                  className="w-full rounded-2xl border border-white/15 bg-ocean-950/60 px-4 py-3 pl-10 text-sm text-white placeholder:text-ivory-200/40 focus:border-gold-400 focus:outline-none"
                />
                <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-300" />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-full bg-gold-400 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-ocean-950 transition hover:bg-gold-300 disabled:opacity-60"
          >
            {submitting
              ? 'Verifying Admin...'
              : isRegister
              ? 'Register Admin Account'
              : 'Sign In to Admin Console'}
          </button>
        </form>

        <div className="mt-6 rounded-2xl border border-white/10 bg-ocean-950/50 p-4">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Demo Admin Preview
          </p>
          <p className="mt-1 text-[11px] text-ivory-200/65">
            Preview the Admin Console immediately without a running MongoDB server:
          </p>
          <button
            type="button"
            onClick={handleDemoAdmin}
            className="mt-3 w-full rounded-xl border border-gold-400/40 py-2 text-xs font-semibold text-gold-300 transition hover:bg-gold-400 hover:text-ocean-950"
          >
            Enter Demo Admin Console
          </button>
        </div>

        <div className="mt-6 space-y-2 text-center text-xs text-ivory-200/70">
          <p>
            {isRegister ? 'Already an administrator?' : 'Need a new admin account?'}{' '}
            <Link to={isRegister ? '/admin/login' : '/admin/register'} className="font-semibold text-gold-300 hover:underline">
              {isRegister ? 'Admin Sign In' : 'Register Admin'}
            </Link>
          </p>
          <p>
            <Link to="/login" className="text-ivory-200/60 hover:text-gold-300 hover:underline">
              ← Back to Traveler Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
