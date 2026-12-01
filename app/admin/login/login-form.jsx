'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Complete Supabase Magic Link callback tokens from URL hash cleanly via httpOnly cookie API
  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.hash) return;
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token') || '';
    if (!accessToken) return;

    window.history.replaceState(null, '', window.location.pathname);
    setLoading(true);
    fetch('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'exchange', accessToken, refreshToken })
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Magic link sign-in failed.');
        router.replace('/admin');
        router.refresh();
      })
      .catch((err) => {
        setError(err?.message || 'Unable to verify magic link.');
        setLoading(false);
      });
  }, [router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const payload =
        mode === 'password'
          ? { mode: 'password', identifier: email.trim(), password }
          : { mode: 'magic', email: email.trim(), redirectTo: `${window.location.origin}/admin/login` };

      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Sign-in failed.');

      if (mode === 'magic') {
        setNotice('Magic sign-in link sent. Check your inbox and open the link on this browser.');
      } else {
        router.replace('/admin');
        router.refresh();
      }
    } catch (err) {
      setError(err?.message || 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-shell admin-login-wrap">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <p className="eyebrow">Restricted Workspace</p>
        <h1 id="admin-login-title" className="beat-title">Admin.</h1>
        <p>Sign in with your Admin username &amp; password or an allowlisted email via Supabase Auth.</p>

        <div className="admin-mode-tabs" role="tablist" aria-label="Sign-in method">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'password'}
            className={`button ${mode === 'password' ? 'button-primary' : 'button-secondary outline outline--pill outline--interactive'}`}
            onClick={() => { setMode('password'); setError(''); setNotice(''); }}
          >
            Password
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'magic'}
            className={`button ${mode === 'magic' ? 'button-primary' : 'button-secondary outline outline--pill outline--interactive'}`}
            onClick={() => { setMode('magic'); setError(''); setNotice(''); }}
          >
            Magic Link
          </button>
        </div>

        <form className="admin-form" onSubmit={handleSubmit}>
          <label className="admin-field">
            <span>{mode === 'magic' ? 'Admin Email' : 'Username or Admin Email'}</span>
            <input
              type={mode === 'magic' ? 'email' : 'text'}
              required
              autoComplete={mode === 'magic' ? 'email' : 'username'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={mode === 'magic' ? 'you@domain.com' : 'Admin or you@domain.com'}
            />
          </label>

          {mode === 'password' && (
            <label className="admin-field">
              <span>Password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
              />
            </label>
          )}

          {error && <div className="admin-status error" role="alert">{error}</div>}
          {notice && <div className="admin-status success" role="status">{notice}</div>}

          <button type="submit" className="button button-primary admin-accent-btn" disabled={loading}>
            {loading ? 'Verifying…' : mode === 'magic' ? 'Send Magic Link' : 'Sign In'}
          </button>
        </form>
      </section>
    </main>
  );
}
