import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Alert, Spinner, StatusBadge, formatDate } from '@/components/ui';
import type { Profile } from '@/lib/types';

export function LoginPage() {
  const { profile, sessionLoaded, isAdmin, isEditor } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tracked, setTracked] = useState<Profile | null>(null);
  const [trackEmail, setTrackEmail] = useState('');
  const [trackError, setTrackError] = useState<string | null>(null);

  useEffect(() => {
    if (sessionLoaded && profile) {
      navigate(isEditor ? '/admin/applications' : '/dashboard', { replace: true });
    }
  }, [sessionLoaded, profile, isEditor, navigate]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (error) setError(error.message);
  }

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    setTrackError(null);
    setTracked(null);
    const { data: rpcRow, error: rpcError } = await supabase.rpc(
      'lookup_application_status',
      { lookup_email: trackEmail.trim().toLowerCase() }
    );
    if (rpcError) {
      setTrackError('Could not look up that application.');
      return;
    }
    if (!rpcRow || rpcRow.length === 0) {
      setTrackError('No application found for that email.');
      return;
    }
    setTracked(rpcRow[0] as Profile);
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-8 py-6 sm:grid-cols-2">
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h1 className="font-serif text-2xl font-bold text-brand-900">
          Reporter Login
        </h1>
        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          {error && <Alert kind="error">{error}</Alert>}
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Email</span>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Password</span>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-brand-800 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {loading ? <Spinner /> : 'Sign in'}
          </button>
          <p className="text-center text-sm text-slate-500">
            Not yet registered?{' '}
            <Link to="/register" className="font-medium text-brand-700 hover:underline">
              Apply here
            </Link>
          </p>
        </form>
      </div>

      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="font-serif text-xl font-bold text-brand-900">
          Track Application Status
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Enter the email you applied with to check where your application
          stands — no sign-in needed.
        </p>
        <form onSubmit={handleTrack} className="mt-4 space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Email</span>
            <input
              required
              type="email"
              value={trackEmail}
              onChange={(e) => setTrackEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand-600 focus:outline-none"
            />
          </label>
          <button className="w-full rounded-lg border border-brand-800 py-2.5 font-semibold text-brand-800 hover:bg-brand-50">
            Check status
          </button>
        </form>
        {trackError && (
          <div className="mt-4">
            <Alert kind="error">{trackError}</Alert>
          </div>
        )}
        {tracked && (
          <div className="mt-4 rounded-lg border border-slate-200 p-4 text-sm">
            <p>
              Application:{' '}
              <span className="font-mono">{tracked.application_no}</span>
            </p>
            <p className="mt-2 flex items-center gap-2">
              Status: <StatusBadge status={tracked.status} />
            </p>
            {tracked.status === 'approved' && tracked.reporter_id && (
              <p className="mt-2">
                Reporter ID: <span className="font-mono">{tracked.reporter_id}</span>
              </p>
            )}
            {tracked.status === 'approved' && (
              <p className="mt-2 text-xs text-slate-500">
                Approved on {formatDate(tracked.approved_at)}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
