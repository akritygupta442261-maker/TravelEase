import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, Shield, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';

export default function AuthPage({ mode = 'login' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register, enterDemoSession, requestPasswordReset } = useAuth();
  const { showToast } = useToast();

  const isRegister = mode === 'register';
  const redirectTo = location.state?.from?.pathname || '/dashboard';
  const redirectSearch = location.state?.from?.search || '';
  const redirectState = location.state?.from?.state;

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotResult, setForgotResult] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    if (isRegister && form.name.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = isRegister
        ? await register({ name: form.name.trim(), email: form.email.trim(), password: form.password })
        : await login({ email: form.email.trim(), password: form.password });

      showToast({
        type: 'success',
        title: isRegister ? 'Welcome to TravelEase' : `Welcome back, ${signedInUser.name}`,
        description:
          signedInUser.role === 'admin'
            ? 'TravelEase operations console unlocked.'
            : 'Your personal concierge dashboard is ready.',
      });
      navigate(
        signedInUser.role === 'admin' ? '/admin' : `${redirectTo}${redirectSearch}`,
        { replace: true, state: signedInUser.role === 'admin' ? undefined : redirectState }
      );
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = (role) => {
    const demoUser = enterDemoSession(role);
    showToast({
      type: 'info',
      title: `Demo Mode: ${demoUser.name}`,
      description: 'Signed into client-side preview session (no database required).',
    });
    navigate(role === 'admin' ? '/admin' : '/dashboard', { replace: true });
  };

  const handleForgotSubmit = async (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail.trim())) return;
    try {
      const res = await requestPasswordReset(forgotEmail.trim());
      setForgotResult(res?.message || 'If an account matches that email, reset instructions have been prepared.');
    } catch (err) {
      setForgotResult(err.message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ocean-950 px-4 pb-16 pt-28 text-ivory-100">
      <div className="w-full max-w-md rounded-3xl border border-gold-400/25 bg-ocean-900/80 p-8 shadow-glass backdrop-blur-xl">
        <span className="te-eyebrow-light">TravelEase Member Access</span>
        <h1 className="mt-2 font-editorial text-4xl font-medium text-white">
          {isRegister ? 'Begin your journey' : 'Welcome back'}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-ivory-200/75">
          {isRegister
            ? 'Create a TravelEase profile to save destinations, track bookings, and review voyages.'
            : 'Sign in to access your saved destinations, itineraries, and concierge desk.'}
        </p>

        {errorMsg && (
          <div role="alert" className="mt-5 rounded-2xl border border-red-400/40 bg-red-950/50 px-4 py-3 text-xs text-red-100">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {isRegister && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-ivory-200">Full Name</label>
              <input
                id="auth-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Elena Vance"
                className="mt-1.5 w-full rounded-2xl border border-white/15 bg-ocean-950/60 px-4 py-3 text-sm text-white placeholder:text-ivory-200/40 focus:border-gold-400 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-ivory-200">Email Address</label>
            <input
              id="auth-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="elena@travelease.demo"
              className="mt-1.5 w-full rounded-2xl border border-white/15 bg-ocean-950/60 px-4 py-3 text-sm text-white placeholder:text-ivory-200/40 focus:border-gold-400 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="auth-password" className="block text-xs font-medium text-ivory-200">Password</label>
              {!isRegister && (
                <button type="button" onClick={() => { setForgotResult(''); setForgotOpen(true); }} className="text-[11px] font-medium text-gold-300 hover:underline">
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative mt-1.5">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full rounded-2xl border border-white/15 bg-ocean-950/60 px-4 py-3 pr-11 text-sm text-white placeholder:text-ivory-200/40 focus:border-gold-400 focus:outline-none"
              />
              <button type="button" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-ivory-200/60 hover:text-gold-300">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="mt-2 w-full rounded-full bg-gold-400 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-ocean-950 transition hover:bg-gold-300 disabled:opacity-60">
            {submitting ? 'Authenticating...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 rounded-2xl border border-white/10 bg-ocean-950/50 p-4">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Demo Preview Access
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => handleDemo('user')} className="rounded-xl border border-white/15 py-2 text-xs font-medium text-ivory-100 transition hover:border-gold-400/50 hover:text-gold-300">
              Demo Traveler
            </button>
            <button type="button" onClick={() => handleDemo('admin')} className="rounded-xl border border-white/15 py-2 text-xs font-medium text-ivory-100 transition hover:border-gold-400/50 hover:text-gold-300">
              Demo Admin
            </button>
          </div>
        </div>

        <div className="mt-6 space-y-2 text-center text-xs text-ivory-200/70">
          <p>
            {isRegister ? 'Already a member?' : 'New to TravelEase?'}{' '}
            <Link to={isRegister ? '/login' : '/register'} className="font-semibold text-gold-300 hover:underline">
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
          <p>
            <Link to="/admin/login" className="inline-flex items-center gap-1.5 font-medium text-gold-300/90 hover:underline">
              <Shield className="h-3.5 w-3.5" />
              Admin Portal (Login / Register)
            </Link>
          </p>
        </div>
      </div>

      <Modal isOpen={forgotOpen} onClose={() => setForgotOpen(false)} subtitle="Account Recovery" title="Reset Password">
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <p className="text-sm text-ink-600">Enter the email linked to your TravelEase account to generate a recovery token.</p>
          <div className="flex items-center gap-2 rounded-2xl border border-ink-900/15 bg-ivory-50 px-4 py-3">
            <KeyRound className="h-4 w-4 text-ocean-800" />
            <input type="email" required value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} placeholder="traveler@domain.com" className="w-full bg-transparent text-sm text-ink-900 focus:outline-none" />
          </div>
          {forgotResult && <p className="rounded-xl bg-sand-100 p-3 text-xs text-ocean-950">{forgotResult}</p>}
          <div className="flex justify-end">
            <button type="submit" className="rounded-full bg-ocean-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-50">Request Reset</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
