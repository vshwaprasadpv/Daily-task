'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import {
  PASSWORD_CATEGORIES,
  getPlatformGradient,
  extractDomain,
} from '@/lib/passwordHelpers';
import {
  Lock,
  Eye,
  EyeOff,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Search,
  KeyRound,
  Layers,
  LayoutGrid,
  List,
  RefreshCw,
  X,
  RotateCcw,
  FileText,
} from 'lucide-react';

export default function PasswordVault() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [passwords, setPasswords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & View
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');

  // Verify Reveal Modal
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [selectedPasswordRecord, setSelectedPasswordRecord] = useState(null);
  const [loginPassword, setLoginPassword] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Revealed secrets & copied toast feedback
  const [revealedPasswords, setRevealedPasswords] = useState({});
  const [copiedKey, setCopiedKey] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.push('/login');
      return;
    }
    setUser(JSON.parse(storedUser));
    fetchPasswords();
  }, [router]);

  const fetchPasswords = async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch(`/api/passwords?t=${Date.now()}`);
      if (res.ok) {
        const data = await res.json();
        setPasswords(data);
      }
    } catch (err) {
      console.error('Failed to load passwords:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const showCopyFeedback = (key, label) => {
    setCopiedKey(key);
    setToastMsg(`${label} copied to clipboard.`);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? '' : prev));
    }, 2000);
    setTimeout(() => {
      setToastMsg((prev) => (prev === `${label} copied to clipboard.` ? '' : prev));
    }, 3000);
  };

  const logAction = async (id, action) => {
    try {
      await fetch(`/api/passwords/${id}/log`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
    } catch (err) {
      console.error('Failed to log action:', err);
    }
  };

  const handleCopyUsername = (pwd) => {
    navigator.clipboard.writeText(pwd.username);
    logAction(pwd.id, 'COPY_USERNAME');
    showCopyFeedback(`user-${pwd.id}`, `${pwd.platformName} username`);
  };

  const handleOpenWebsite = (pwd) => {
    if (pwd.websiteUrl) {
      window.open(pwd.websiteUrl, '_blank', 'noopener,noreferrer');
      logAction(pwd.id, 'OPEN_WEBSITE');
    }
  };

  const handleRevealClick = (pwd) => {
    if (revealedPasswords[pwd.id]) {
      setRevealedPasswords((prev) => {
        const next = { ...prev };
        delete next[pwd.id];
        return next;
      });
    } else {
      setSelectedPasswordRecord(pwd);
      setVerifyError('');
      setLoginPassword('');
      setVerifyModalOpen(true);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!selectedPasswordRecord) return;
    setVerifying(true);
    setVerifyError('');
    try {
      const res = await fetch(`/api/passwords/${selectedPasswordRecord.id}/reveal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginPassword }),
      });
      const data = await res.json();

      if (res.ok && data.password) {
        setRevealedPasswords((prev) => ({
          ...prev,
          [selectedPasswordRecord.id]: data.password,
        }));
        setVerifyModalOpen(false);
        setLoginPassword('');
      } else {
        setVerifyError(data.error || 'Verification failed');
      }
    } catch {
      setVerifyError('Verification error occurred. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  const handleCopyPassword = (pwd) => {
    const revealed = revealedPasswords[pwd.id];
    if (revealed) {
      navigator.clipboard.writeText(revealed);
      logAction(pwd.id, 'COPY_PASSWORD');
      showCopyFeedback(`pass-${pwd.id}`, `${pwd.platformName} password`);
    } else {
      handleRevealClick(pwd);
    }
  };

  const revealedCount = Object.keys(revealedPasswords).length;

  const filteredPasswords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return passwords.filter((pwd) => {
      const matchesCat = categoryFilter === 'all' || pwd.category === categoryFilter;
      const matchesSearch =
        q === '' ||
        (pwd.platformName || '').toLowerCase().includes(q) ||
        (pwd.username || '').toLowerCase().includes(q) ||
        (pwd.category || '').toLowerCase().includes(q) ||
        (pwd.websiteUrl || '').toLowerCase().includes(q) ||
        (pwd.client?.name || '').toLowerCase().includes(q) ||
        (pwd.notes || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [passwords, categoryFilter, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts = { all: passwords.length };
    PASSWORD_CATEGORIES.forEach((cat) => {
      counts[cat] = passwords.filter((p) => p.category === cat).length;
    });
    return counts;
  }, [passwords]);

  const twoFactorCount = useMemo(
    () => passwords.filter((p) => p.twoFactorEnabled).length,
    [passwords]
  );

  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)]">
      <Sidebar />

      <main className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        {/* Sticky Apple Vibrancy Header */}
        <header className="h-16 min-h-16 border-b border-[var(--glass-border)] px-4 lg:px-8 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2 truncate">
              <Lock className="w-4 h-4 text-[var(--primary)] flex-shrink-0" />
              <span>Password Vault</span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Encrypted team credentials verified on demand with audit logging
            </p>
          </div>

          <div className="flex items-center gap-2">
            {revealedCount > 0 && (
              <button
                type="button"
                onClick={() => setRevealedPasswords({})}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/12 border border-amber-500/25 text-amber-500 text-xs font-semibold cursor-pointer hover:bg-amber-500/20 transition-all"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>Hide All ({revealedCount})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fetchPasswords(true)}
              disabled={refreshing}
              title="Refresh Vault"
              className="p-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8 space-y-6 flex-1 max-w-[1500px] w-full mx-auto">
          {toastMsg && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-[var(--success)] text-xs font-semibold animate-slide-up"
            >
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 flex-shrink-0" />
                <span>{toastMsg}</span>
              </div>
              <button type="button" onClick={() => setToastMsg('')} className="p-1 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-panel p-4 sm:p-5 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">Accessible Vaults</span>
                <p className="text-2xl font-bold text-[var(--text-primary)] mt-1 tabular-nums">{passwords.length}</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
            </div>

            <div className="glass-panel p-4 sm:p-5 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">Active Categories</span>
                <p className="text-2xl font-bold text-[var(--text-primary)] mt-1 tabular-nums">
                  {new Set(passwords.map((p) => p.category)).size}
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-indigo-500/12 text-indigo-500 flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
            </div>

            <div className="glass-panel p-4 sm:p-5 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">2FA Protected</span>
                <p className="text-2xl font-bold text-emerald-500 mt-1 tabular-nums">{twoFactorCount}</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/12 text-emerald-500 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Search, Category Filter & View Toggle */}
          {passwords.length > 0 && (
            <div className="glass-panel p-3.5 sm:p-4 rounded-2xl space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search platform, email, client, or notes..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2">
                  {(searchQuery || categoryFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setCategoryFilter('all');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}

                  <div className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)]">
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      aria-label="Grid view"
                      className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                        viewMode === 'grid'
                          ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      aria-label="Table view"
                      className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                        viewMode === 'table'
                          ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {['all', ...PASSWORD_CATEGORIES].map((cat) => {
                  if (cat !== 'all' && categoryCounts[cat] === 0) return null;
                  const active = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        active
                          ? 'bg-[var(--primary-soft)] text-[var(--primary)] border border-[var(--primary)]/25'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-transparent hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span>{cat === 'all' ? 'All Vaults' : cat}</span>
                      <span className="text-[10px] opacity-80 tabular-nums">{categoryCounts[cat] || 0}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {loading ? (
            <div className="glass-panel rounded-2xl p-16 flex flex-col items-center justify-center gap-3">
              <div className="spinner" />
              <p className="text-xs font-medium text-[var(--text-muted)]">Unlocking vault directory...</p>
            </div>
          ) : passwords.length === 0 ? (
            <div className="glass-panel p-14 text-center rounded-2xl space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] flex items-center justify-center mx-auto text-[var(--text-muted)]">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">No Passwords Assigned</h3>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                You currently do not have access to any shared company credentials. Contact an administrator if you need access.
              </p>
            </div>
          ) : filteredPasswords.length === 0 ? (
            <div className="glass-panel p-12 text-center rounded-2xl space-y-2">
              <p className="text-sm font-bold text-[var(--text-primary)]">No matching credentials</p>
              <p className="text-xs text-[var(--text-muted)]">Try clearing your search or selecting All Vaults.</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredPasswords.map((pwd) => {
                const revealed = revealedPasswords[pwd.id];
                const domain = extractDomain(pwd.websiteUrl);
                return (
                  <div key={pwd.id} className="glass-panel glass-panel-hover rounded-2xl flex flex-col justify-between overflow-hidden">
                    <div className="p-5 space-y-4">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${getPlatformGradient(pwd.platformName)} flex items-center justify-center text-white keep-white font-bold text-sm shadow-[var(--shadow-sm)] flex-shrink-0`}
                          >
                            {pwd.platformName?.charAt(0)?.toUpperCase() || 'K'}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">{pwd.platformName}</h3>
                            <p className="text-[11px] text-[var(--text-muted)] truncate">
                              {domain || pwd.category}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 flex-shrink-0">
                          <span className="px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] text-[10px] font-semibold text-[var(--text-secondary)]">
                            {pwd.category}
                          </span>
                          {pwd.twoFactorEnabled && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-500 border border-emerald-500/25 text-[9px] font-bold">
                              2FA Enabled
                            </span>
                          )}
                        </div>
                      </div>

                      {pwd.client && (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--primary-soft)] text-[var(--primary)] text-[11px] font-semibold">
                          <span>Client: {pwd.client.name}</span>
                        </div>
                      )}

                      {/* Username Row */}
                      <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-muted)] block">
                              Username / Login
                            </span>
                            <span className="text-xs font-medium text-[var(--text-primary)] truncate block">
                              {pwd.username}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyUsername(pwd)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--glass-border)] hover:border-[var(--glass-border-h)] text-[11px] font-semibold text-[var(--text-primary)] transition-all cursor-pointer flex-shrink-0"
                          >
                            {copiedKey === `user-${pwd.id}` ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                <span className="text-emerald-500">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* Password Row */}
                        <div className="pt-2.5 border-t border-[var(--glass-border)] flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-muted)] block">
                              Password
                            </span>
                            <span className="font-mono text-xs text-[var(--text-primary)] tracking-wider truncate block">
                              {revealed || '••••••••••••'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => handleRevealClick(pwd)}
                              title={revealed ? 'Hide password' : 'Reveal password'}
                              className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--glass-border)] hover:border-[var(--primary)] text-[var(--text-secondary)] hover:text-[var(--primary)] transition-all cursor-pointer"
                            >
                              {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyPassword(pwd)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--primary-soft)] text-[var(--primary)] text-[11px] font-semibold hover:opacity-90 transition-all cursor-pointer"
                            >
                              {copiedKey === `pass-${pwd.id}` ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                                  <span className="text-emerald-500">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>{revealed ? 'Copy' : 'Unlock'}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {pwd.notes && (
                        <div className="flex items-start gap-2 text-[11px] text-[var(--text-muted)]">
                          <FileText className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                          <p className="line-clamp-2">{pwd.notes}</p>
                        </div>
                      )}
                    </div>

                    {pwd.websiteUrl && (
                      <div className="px-5 py-3 border-t border-[var(--glass-border)] bg-[var(--bg-subtle)] flex items-center justify-between">
                        <span className="text-[11px] text-[var(--text-muted)] truncate max-w-[65%]">{domain}</span>
                        <button
                          type="button"
                          onClick={() => handleOpenWebsite(pwd)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)] hover:border-[var(--primary)] text-[var(--text-primary)] text-[11px] font-semibold transition-all cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-[var(--primary)]" />
                          <span>Launch</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="glass-panel rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--glass-border)] bg-[var(--bg-subtle)]">
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Platform</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Category</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Username</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Password</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--glass-border)]">
                    {filteredPasswords.map((pwd) => {
                      const revealed = revealedPasswords[pwd.id];
                      return (
                        <tr key={pwd.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                          <td className="p-4">
                            <div className="font-bold text-[var(--text-primary)]">{pwd.platformName}</div>
                            {pwd.client && <div className="text-[11px] text-[var(--primary)] mt-0.5">{pwd.client.name}</div>}
                          </td>
                          <td className="p-4">
                            <span className="px-2.5 py-1 bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-full text-[11px] font-medium text-[var(--text-secondary)]">
                              {pwd.category}
                            </span>
                          </td>
                          <td className="p-4 text-[var(--text-secondary)]">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-[var(--text-primary)]">{pwd.username}</span>
                              <button
                                type="button"
                                onClick={() => handleCopyUsername(pwd)}
                                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                                title="Copy username"
                              >
                                {copiedKey === `user-${pwd.id}` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[var(--text-primary)] tracking-wider">
                                {revealed || '••••••••••••'}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRevealClick(pwd)}
                                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
                                title={revealed ? 'Hide' : 'Reveal'}
                              >
                                {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyPassword(pwd)}
                                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
                                title={revealed ? 'Copy Password' : 'Verify & Copy'}
                              >
                                {copiedKey === `pass-${pwd.id}` ? (
                                  <Check className="w-4 h-4 text-emerald-500" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="p-4 text-right">
                            {pwd.websiteUrl && (
                              <button
                                type="button"
                                onClick={() => handleOpenWebsite(pwd)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] hover:border-[var(--primary)] text-[11px] font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
                              >
                                <ExternalLink className="w-3.5 h-3.5 text-[var(--primary)]" />
                                <span>Launch</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Security Verification Modal */}
      {verifyModalOpen && selectedPasswordRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="glass-panel rounded-3xl w-full max-w-md overflow-hidden animate-slide-up relative">
            <button
              type="button"
              onClick={() => setVerifyModalOpen(false)}
              aria-label="Close verification modal"
              className="absolute right-4 top-4 p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-6 border-b border-[var(--glass-border)]">
              <div className="flex items-center gap-2 text-[var(--primary)] mb-1">
                <ShieldCheck className="w-5 h-5" />
                <span className="text-[11px] font-bold uppercase tracking-wider">Security Verification</span>
              </div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Unlock {selectedPasswordRecord.platformName}
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Re-enter your account login password to decrypt this credential.
              </p>
            </div>

            <form onSubmit={handleVerify} className="p-6 space-y-4">
              {verifyError && (
                <div role="alert" className="p-3 bg-red-500/10 border border-red-500/25 rounded-xl flex items-center gap-2 text-[var(--danger)] text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{verifyError}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Your Account Password
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                  autoFocus
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl px-4 py-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)] transition-colors"
                  placeholder="Enter login password..."
                />
              </div>

              <div className="pt-2 flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setVerifyModalOpen(false)}
                  disabled={verifying}
                  className="px-4 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={verifying || !loginPassword}
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white keep-white hover:opacity-95 transition-opacity disabled:opacity-50 cursor-pointer"
                >
                  {verifying ? 'Verifying...' : 'Reveal Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
