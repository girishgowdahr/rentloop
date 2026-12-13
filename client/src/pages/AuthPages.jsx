import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { Repeat, ShieldCheck, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const DEMO_ROLE_BADGES = {
  renter: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  owner: 'bg-indigo-50 text-indigo-800 border-indigo-200',
};

export const LoginPage = () => {
  const { login, demoLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [demoAccounts, setDemoAccounts] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get('/auth/demo')
      .then(({ data }) => {
        if (!active || !data?.enabled || !Array.isArray(data.accounts)) return;
        setDemoAccounts(
          data.accounts.filter((acc) => acc.role === 'renter' || acc.role === 'owner')
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const redirectUser = (loggedInUser) => {
    const from = location.state?.from?.pathname;
    if (from) return navigate(from, { replace: true });
    if (loggedInUser.role === 'admin') return navigate('/dashboard/admin');
    if (loggedInUser.role === 'owner') return navigate('/dashboard/owner');
    return navigate('/dashboard/renter');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      redirectUser(user);
    } catch (err) {
      setFormError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (acc) => {
    if (submitting) return;
    setFormError('');
    setSubmitting(true);
    try {
      const user = await demoLogin(acc.role);
      showToast(`Signed in as ${user.name} (${user.role})`, 'success');
      redirectUser(user);
    } catch (err) {
      setFormError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm max-w-md w-full p-8 space-y-6">
        <div className="text-center">
          <div className="w-11 h-11 rounded-2xl bg-indigo-900 text-white flex items-center justify-center mx-auto mb-3">
            <Repeat className="w-6 h-6 text-emerald-400" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Sign in to RentLoop
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Access your rentals, listings, and real-time messages
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-indigo-700 hover:underline font-medium"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-600"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-60 text-white font-semibold text-sm transition"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Controlled Evaluation Demo Quick Access (shown only when backend demo auth is explicitly enabled) */}
        {demoAccounts.length > 0 && (
          <div className="pt-4 border-t border-slate-100">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 text-center mb-3">
              Evaluation Demo Access
            </p>
            <div className="grid grid-cols-2 gap-2">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickDemo(acc)}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold hover:opacity-90 transition ${
                    DEMO_ROLE_BADGES[acc.role] || 'bg-slate-100 text-slate-800 border-slate-300'
                  }`}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="text-center text-sm text-slate-600">
          New to RentLoop?{' '}
          <Link to="/register" className="text-indigo-700 font-semibold hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export const RegisterPage = () => {
  const [searchParams] = useSearchParams();
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: searchParams.get('role') === 'owner' ? 'owner' : 'renter',
    phone: '',
    city: 'Bengaluru',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    setSubmitting(true);
    try {
      const user = await register({
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        city: form.city.trim(),
      });
      showToast('Account created successfully!', 'success');
      navigate(user.role === 'owner' ? '/dashboard/owner' : '/dashboard/renter');
    } catch (err) {
      setFormError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm max-w-lg w-full p-8 space-y-6">
        <div className="text-center">
          <div className="w-11 h-11 rounded-2xl bg-indigo-900 text-white flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Create Your RentLoop Account
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Join as a Renter or Gear Owner in under 60 seconds
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            {['renter', 'owner'].map((roleOpt) => (
              <button
                key={roleOpt}
                type="button"
                onClick={() => setForm((f) => ({ ...f, role: roleOpt }))}
                className={`p-3 rounded-2xl border text-left transition ${
                  form.role === roleOpt
                    ? 'border-indigo-700 bg-indigo-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <p className="font-semibold text-sm text-slate-900 capitalize">
                  I want to {roleOpt === 'owner' ? 'List & Earn' : 'Rent Gear'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Role: <span className="uppercase font-semibold">{roleOpt}</span>
                </p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Aarav Mehta"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                City
              </label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                placeholder="Bengaluru"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="aarav@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password (min 6 chars)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-60 text-white font-semibold text-sm transition"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-700 font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export const ForgotResetPasswordPage = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState('request'); // 'request' | 'reset'
  const [previewToken, setPreviewToken] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      showToast(data.message, 'success');
      if (data.resetTokenPreview) {
        setPreviewToken(data.resetTokenPreview);
        setToken(data.resetTokenPreview);
      }
      setStep('reset');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        token: token.trim(),
        password: newPassword,
      });
      showToast(data.message, 'success');
      navigate('/login');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm max-w-md w-full p-8 space-y-5">
        <div className="text-center">
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-800 flex items-center justify-center mx-auto mb-3">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {step === 'request' ? 'Forgot Password' : 'Reset Password'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {step === 'request'
              ? 'Generate a secure 30-minute reset token'
              : 'Enter your reset token and new password'}
          </p>
        </div>

        {step === 'request' ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Registered email address"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-900 text-white font-semibold text-sm"
            >
              Send Reset Token
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            {previewToken && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <span className="font-semibold">Dev Reset Token Preview:</span>{' '}
                <code className="break-all">{previewToken}</code>
              </div>
            )}
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Reset token"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-600 text-white font-semibold text-sm"
            >
              Update Password
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
