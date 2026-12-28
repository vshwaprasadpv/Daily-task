'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Key, Mail, AlertTriangle, ArrowRight } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeProvider';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Authentication failed');

      localStorage.setItem('user', JSON.stringify(data.user));

      if (['SUPER_ADMIN', 'ADMIN'].includes(data.user.role)) {
        router.push('/admin');
      } else {
        router.push('/');
      }
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[var(--bg-primary)] px-4 py-12 overflow-hidden">
      {/* Subtle Apple-inspired ambient radial glow */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -top-24 left-1/4 w-[420px] h-[420px] bg-[var(--primary)] opacity-[0.07] rounded-full blur-[120px]" />
        <div className="absolute -bottom-24 right-1/4 w-[380px] h-[380px] bg-[var(--secondary)] opacity-[0.07] rounded-full blur-[120px]" />
      </div>

      {/* Floating Appearance Switcher */}
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle variant="compact" />
      </div>

      {/* Login Card */}
      <div className="w-full max-w-[420px] p-7 sm:p-9 rounded-3xl glass-panel relative z-10 animate-slide-up">
        <div className="text-center mb-8">
          <div className="inline-flex w-14 h-14 p-2.5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] shadow-[var(--shadow-sm)] mb-4 items-center justify-center">
            <img src="/icon.png" alt="Creative Productivity Hub" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Creative Productivity Hub
          </h1>
          <p className="text-[13px] text-[var(--text-muted)] mt-1.5 font-medium">
            Sign in to log completed work and review analytics
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center gap-3 text-[var(--danger)] text-xs font-semibold"
          >
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-identifier" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Username, Email, or Mobile
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
              <input
                id="login-identifier"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="name@company.com"
                className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-3 pl-10 pr-4 text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary-soft)] transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Password
            </label>
            <div className="relative">
              <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-3 pl-10 pr-4 text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary-soft)] transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-3 bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white keep-white text-[13px] font-semibold py-3 rounded-xl shadow-[var(--shadow-sm)] hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <div className="spinner !border-white/30 !border-t-white" />
            ) : (
              <>
                <span>Continue to Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
