'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import {
  PASSWORD_CATEGORIES,
  AVAILABLE_ROLES,
  getPlatformGradient,
  extractDomain,
  generateStrongPassword,
  getPasswordStrength,
} from '@/lib/passwordHelpers';
import {
  Lock,
  Plus,
  Edit2,
  Trash2,
  Shield,
  ShieldCheck,
  Eye,
  EyeOff,
  Copy,
  Check,
  ExternalLink,
  Key,
  Search,
  RefreshCw,
  LayoutGrid,
  List,
  Wand2,
  X,
  AlertCircle,
  CheckCircle2,
  Users,
  RotateCcw,
} from 'lucide-react';

export default function AdminPasswordManager() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [passwords, setPasswords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & View
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [accessFilter, setAccessFilter] = useState('all'); // 'all' | 'unassigned' | '2fa'
  const [viewMode, setViewMode] = useState('table');

  // Toast Feedback
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  // Add / Edit Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [accessTab, setAccessTab] = useState('roles'); // 'roles' | 'users'
  const [showModalPassword, setShowModalPassword] = useState(false);

  const [platformName, setPlatformName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [category, setCategory] = useState('Design Tools');
  const [clientId, setClientId] = useState('');
  const [notes, setNotes] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [status, setStatus] = useState('ACTIVE');
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Admin Reveal Verification Modal
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [revealTarget, setRevealTarget] = useState(null);
  const [loginPassword, setLoginPassword] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [revealedPasswords, setRevealedPasswords] = useState({});

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.push('/login');
      return;
    }
    const sessionUser = JSON.parse(storedUser);
    if (!['SUPER_ADMIN', 'ADMIN'].includes(sessionUser.role)) {
      router.push('/');
      return;
    }
    setUser(sessionUser);
    fetchData();
  }, [router]);

  const showToast = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const fetchData = async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const [pwdRes, usersRes, clientsRes] = await Promise.all([
        fetch(`/api/passwords?t=${Date.now()}`),
        fetch(`/api/users?t=${Date.now()}`),
        fetch(`/api/clients?t=${Date.now()}`),
      ]);

      if (pwdRes.ok) setPasswords(await pwdRes.json());
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setEmployees(Array.isArray(usersData) ? usersData.filter((u) => u.status === 'ACTIVE') : []);
      }
      if (clientsRes.ok) {
        const clientsData = await clientsRes.json();
        setClients(Array.isArray(clientsData) ? clientsData : []);
      }
    } catch (err) {
      setErrorMsg('Failed to load credentials: ' + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleOpenModal = (pwd = null) => {
    setShowModalPassword(false);
    setAccessTab('roles');
    if (pwd) {
      setEditingId(pwd.id);
      setPlatformName(pwd.platformName);
      setWebsiteUrl(pwd.websiteUrl || '');
      setUsername(pwd.username);
      setPassword('');
      setCategory(pwd.category || 'Design Tools');
      setClientId(pwd.clientId || '');
      setNotes(pwd.notes || '');
      setExpiryDate(pwd.expiryDate ? new Date(pwd.expiryDate).toISOString().split('T')[0] : '');
      setTwoFactorEnabled(Boolean(pwd.twoFactorEnabled));
      setStatus(pwd.status || 'ACTIVE');
      setSelectedRoles(pwd.roleAccess ? pwd.roleAccess.map((r) => r.role) : []);
      setSelectedUserIds(pwd.userAccess ? pwd.userAccess.map((u) => u.userId) : []);
    } else {
      setEditingId(null);
      setPlatformName('');
      setWebsiteUrl('');
      setUsername('');
      setPassword('');
      setCategory('Design Tools');
      setClientId('');
      setNotes('');
      setExpiryDate('');
      setTwoFactorEnabled(false);
      setStatus('ACTIVE');
      setSelectedRoles([]);
      setSelectedUserIds([]);
    }
    setShowModal(true);
  };

  const toggleRole = (role) => {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const toggleUserAccess = (uId) => {
    setSelectedUserIds((prev) =>
      prev.includes(uId) ? prev.filter((id) => id !== uId) : [...prev, uId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    const payload = {
      platformName,
      websiteUrl,
      username,
      category,
      clientId: clientId || null,
      notes,
      expiryDate: expiryDate || null,
      twoFactorEnabled,
      roles: selectedRoles,
      users: selectedUserIds,
      status,
    };

    if (password) {
      payload.password = password;
    }

    try {
      const url = editingId ? `/api/passwords/${editingId}` : '/api/passwords';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        setShowModal(false);
        showToast(editingId ? `Updated "${platformName}".` : `Added "${platformName}" to vault.`);
        fetchData(true);
      } else {
        setErrorMsg(data.error || 'Failed to save credentials');
      }
    } catch {
      setErrorMsg('An unexpected error occurred while saving.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (pwd) => {
    if (!confirm(`Delete "${pwd.platformName}" credentials permanently? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/passwords/${pwd.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        showToast(`Deleted "${pwd.platformName}".`);
        fetchData(true);
      } else {
        setErrorMsg(data.error || 'Failed to delete credentials');
      }
    } catch {
      setErrorMsg('Failed to delete credentials');
    }
  };

  const handleCopyText = (key, text, label) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast(`${label} copied.`);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2000);
  };

  const handleRevealClick = (pwd) => {
    if (revealedPasswords[pwd.id]) {
      setRevealedPasswords((prev) => {
        const next = { ...prev };
        delete next[pwd.id];
        return next;
      });
    } else {
      setRevealTarget(pwd);
      setLoginPassword('');
      setVerifyError('');
      setVerifyModalOpen(true);
    }
  };

  const handleVerifyReveal = async (e) => {
    e.preventDefault();
    if (!revealTarget) return;
    setVerifying(true);
    setVerifyError('');
    try {
      const res = await fetch(`/api/passwords/${revealTarget.id}/reveal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginPassword }),
      });
      const data = await res.json();
      if (res.ok && data.password) {
        setRevealedPasswords((prev) => ({ ...prev, [revealTarget.id]: data.password }));
        setVerifyModalOpen(false);
        setLoginPassword('');
      } else {
        setVerifyError(data.error || 'Invalid login password');
      }
    } catch {
      setVerifyError('Verification failed. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  const filteredPasswords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return passwords.filter((pwd) => {
      const matchesCat = categoryFilter === 'all' || pwd.category === categoryFilter;
      const isUnassigned = (pwd.roleAccess?.length || 0) === 0 && (pwd.userAccess?.length || 0) === 0;
      const matchesAccess =
        accessFilter === 'all' ||
        (accessFilter === 'unassigned' && isUnassigned) ||
        (accessFilter === '2fa' && pwd.twoFactorEnabled);
      const matchesSearch =
        q === '' ||
        (pwd.platformName || '').toLowerCase().includes(q) ||
        (pwd.username || '').toLowerCase().includes(q) ||
        (pwd.websiteUrl || '').toLowerCase().includes(q) ||
        (pwd.category || '').toLowerCase().includes(q) ||
        (pwd.client?.name || '').toLowerCase().includes(q) ||
        (pwd.notes || '').toLowerCase().includes(q);
      return matchesCat && matchesAccess && matchesSearch;
    });
  }, [passwords, categoryFilter, accessFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = passwords.length;
    const roleShares = passwords.reduce((acc, p) => acc + (p.roleAccess?.length || 0), 0);
    const twoFactor = passwords.filter((p) => p.twoFactorEnabled).length;
    const unassigned = passwords.filter(
      (p) => (p.roleAccess?.length || 0) === 0 && (p.userAccess?.length || 0) === 0
    ).length;
    return { total, roleShares, twoFactor, unassigned };
  }, [passwords]);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)]">
      <Sidebar />

      <main className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        {/* Sticky Apple Vibrancy Header */}
        <header className="h-16 min-h-16 border-b border-[var(--glass-border)] px-4 lg:px-8 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2 truncate">
              <Shield className="w-4 h-4 text-[var(--primary)] flex-shrink-0" />
              <span>Password Vault Control</span>
            </h2>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Manage encrypted credentials, role access, and 2FA compliance
            </p>
          </div>

          <div className="flex items-center gap-2">
            {Object.keys(revealedPasswords).length > 0 && (
              <button
                type="button"
                onClick={() => setRevealedPasswords({})}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/12 border border-amber-500/25 text-amber-500 text-xs font-semibold cursor-pointer"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>Hide All</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fetchData(true)}
              disabled={refreshing}
              title="Refresh Credentials"
              className="p-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white keep-white text-xs font-semibold py-2 px-4 rounded-xl shadow-[var(--shadow-sm)] hover:opacity-95 active:scale-[0.98] transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Credential</span>
            </button>
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8 space-y-6 flex-1 max-w-[1600px] w-full mx-auto">
          {errorMsg && (
            <div role="alert" className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/25 text-[var(--danger)] text-xs font-medium animate-slide-up">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button type="button" onClick={() => setErrorMsg('')} className="p-1 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {successMsg && (
            <div role="status" className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-[var(--success)] text-xs font-medium animate-slide-up">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
              <button type="button" onClick={() => setSuccessMsg('')} className="p-1 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Actionable KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setAccessFilter('all')}
              className={`text-left glass-panel p-4 sm:p-5 rounded-2xl flex items-center justify-between transition-all cursor-pointer ${
                accessFilter === 'all' ? 'ring-1 ring-[var(--primary)]' : ''
              }`}
            >
              <div>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">Total Credentials</span>
                <p className="text-2xl font-bold text-[var(--text-primary)] mt-1 tabular-nums">{stats.total}</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center">
                <Key className="w-5 h-5" />
              </div>
            </button>

            <div className="glass-panel p-4 sm:p-5 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">Role Assignments</span>
                <p className="text-2xl font-bold text-indigo-500 mt-1 tabular-nums">{stats.roleShares}</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-indigo-500/12 text-indigo-500 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAccessFilter(accessFilter === '2fa' ? 'all' : '2fa')}
              className={`text-left glass-panel p-4 sm:p-5 rounded-2xl flex items-center justify-between transition-all cursor-pointer ${
                accessFilter === '2fa' ? 'ring-1 ring-emerald-500' : ''
              }`}
            >
              <div>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">2FA Protected</span>
                <p className="text-2xl font-bold text-emerald-500 mt-1 tabular-nums">{stats.twoFactor}</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/12 text-emerald-500 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setAccessFilter(accessFilter === 'unassigned' ? 'all' : 'unassigned')}
              className={`text-left glass-panel p-4 sm:p-5 rounded-2xl flex items-center justify-between transition-all cursor-pointer ${
                accessFilter === 'unassigned' ? 'ring-1 ring-amber-500' : ''
              }`}
            >
              <div>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">Unassigned</span>
                <p className={`text-2xl font-bold mt-1 tabular-nums ${stats.unassigned > 0 ? 'text-amber-500' : 'text-[var(--text-primary)]'}`}>
                  {stats.unassigned}
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-amber-500/12 text-amber-500 flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
            </button>
          </div>

          {/* Search & Filter Bar */}
          <div className="glass-panel p-3.5 sm:p-4 rounded-2xl space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search platform, email, client, URL, or notes..."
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
                {(searchQuery || categoryFilter !== 'all' || accessFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                      setAccessFilter('all');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}

                <span className="text-[11px] text-[var(--text-muted)] tabular-nums mr-1">
                  {filteredPasswords.length} shown
                </span>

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
              {['all', ...PASSWORD_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-[var(--primary-soft)] text-[var(--primary)] border border-[var(--primary)]/25'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-transparent hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="glass-panel rounded-2xl p-16 flex flex-col items-center justify-center gap-3">
              <div className="spinner" />
              <p className="text-xs font-medium text-[var(--text-muted)]">Loading encrypted credentials...</p>
            </div>
          ) : filteredPasswords.length === 0 ? (
            <div className="glass-panel rounded-2xl p-14 text-center space-y-2">
              <p className="text-sm font-bold text-[var(--text-primary)]">No matching credentials found</p>
              <p className="text-xs text-[var(--text-muted)]">
                Add a new credential or clear your active search filters.
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredPasswords.map((pwd) => {
                const revealed = revealedPasswords[pwd.id];
                const domain = extractDomain(pwd.websiteUrl);
                return (
                  <div key={pwd.id} className="glass-panel glass-panel-hover rounded-2xl flex flex-col justify-between overflow-hidden">
                    <div className="p-5 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${getPlatformGradient(pwd.platformName)} flex items-center justify-center text-white keep-white font-bold text-sm flex-shrink-0`}>
                            {pwd.platformName?.charAt(0)?.toUpperCase() || 'K'}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">{pwd.platformName}</h3>
                            {pwd.websiteUrl ? (
                              <a
                                href={pwd.websiteUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[11px] text-[var(--primary)] hover:underline inline-flex items-center gap-1 truncate max-w-full"
                              >
                                <span className="truncate">{domain}</span>
                                <ExternalLink className="w-3 h-3 flex-shrink-0" />
                              </a>
                            ) : (
                              <p className="text-[11px] text-[var(--text-muted)]">{pwd.category}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          <span className="px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] text-[10px] font-semibold text-[var(--text-secondary)]">
                            {pwd.category}
                          </span>
                          {pwd.status !== 'ACTIVE' && (
                            <span className="px-2 py-0.5 rounded-full bg-red-500/12 text-[var(--danger)] text-[9px] font-bold">
                              {pwd.status}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[var(--text-primary)] font-medium truncate">{pwd.username}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(`u-${pwd.id}`, pwd.username, 'Username')}
                            className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            title="Copy Username"
                          >
                            {copiedKey === `u-${pwd.id}` ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>

                        <div className="pt-2 border-t border-[var(--glass-border)] flex items-center justify-between gap-2">
                          <span className="font-mono text-[var(--text-primary)] truncate">
                            {revealed || '••••••••••••'}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleRevealClick(pwd)}
                              className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--primary)] cursor-pointer"
                              title={revealed ? 'Hide' : 'Reveal'}
                            >
                              {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            {revealed && (
                              <button
                                type="button"
                                onClick={() => handleCopyText(`p-${pwd.id}`, revealed, 'Password')}
                                className="p-1.5 rounded-lg bg-[var(--primary-soft)] text-[var(--primary)] cursor-pointer"
                                title="Copy Password"
                              >
                                {copiedKey === `p-${pwd.id}` ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {pwd.twoFactorEnabled && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-500 text-[10px] font-bold">
                            2FA
                          </span>
                        )}
                        {pwd.client && (
                          <span className="px-2 py-0.5 rounded-full bg-sky-500/12 text-sky-500 text-[10px] font-semibold">
                            {pwd.client.name}
                          </span>
                        )}
                        {pwd.roleAccess?.slice(0, 3).map((r, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-[var(--primary-soft)] text-[var(--primary)] rounded-full text-[10px] font-semibold">
                            {r.role.replace(/_/g, ' ')}
                          </span>
                        ))}
                        {(pwd.roleAccess?.length || 0) > 3 && (
                          <span className="px-2 py-0.5 bg-[var(--bg-subtle)] text-[var(--text-muted)] rounded-full text-[10px] font-semibold">
                            +{pwd.roleAccess.length - 3} more
                          </span>
                        )}
                        {(pwd.roleAccess?.length || 0) === 0 && (pwd.userAccess?.length || 0) === 0 && (
                          <span className="text-[11px] text-amber-500 font-medium">No access assigned</span>
                        )}
                      </div>
                    </div>

                    <div className="px-5 py-3 border-t border-[var(--glass-border)] bg-[var(--bg-subtle)] flex items-center justify-between">
                      <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                        {pwd.userAccess?.length || 0} direct users
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenModal(pwd)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--glass-border)] hover:border-[var(--primary)] text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        {user.role === 'SUPER_ADMIN' && (
                          <button
                            type="button"
                            onClick={() => handleDelete(pwd)}
                            className="p-1.5 rounded-lg bg-red-500/10 text-[var(--danger)] hover:bg-red-500/20 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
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
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Platform & URL</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Username / Secret</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Category</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Access Control</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--glass-border)]">
                    {filteredPasswords.map((pwd) => {
                      const revealed = revealedPasswords[pwd.id];
                      return (
                        <tr key={pwd.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${getPlatformGradient(pwd.platformName)} flex items-center justify-center text-white keep-white font-bold text-xs flex-shrink-0`}>
                                {pwd.platformName?.charAt(0)?.toUpperCase() || 'K'}
                              </div>
                              <div>
                                <div className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                                  <span>{pwd.platformName}</span>
                                  {pwd.twoFactorEnabled && (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-500 text-[9px] font-bold">2FA</span>
                                  )}
                                </div>
                                {pwd.websiteUrl && (
                                  <a
                                    href={pwd.websiteUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[11px] text-[var(--primary)] hover:underline inline-flex items-center gap-1 mt-0.5"
                                  >
                                    {extractDomain(pwd.websiteUrl)} <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium text-[var(--text-primary)]">{pwd.username}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(`u-${pwd.id}`, pwd.username, 'Username')}
                                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                                  title="Copy username"
                                >
                                  {copiedKey === `u-${pwd.id}` ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px]">
                                <span className="font-mono text-[var(--text-muted)]">
                                  {revealed || '••••••••••••'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRevealClick(pwd)}
                                  className="text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
                                  title={revealed ? 'Hide' : 'Reveal'}
                                >
                                  {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                                {revealed && (
                                  <button
                                    type="button"
                                    onClick={() => handleCopyText(`p-${pwd.id}`, revealed, 'Password')}
                                    className="text-[var(--primary)] cursor-pointer"
                                    title="Copy password"
                                  >
                                    {copiedKey === `p-${pwd.id}` ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="px-2.5 py-1 bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-full text-[11px] font-medium text-[var(--text-secondary)]">
                              {pwd.category}
                            </span>
                            {pwd.client && (
                              <span className="block text-[10px] text-[var(--primary)] font-semibold mt-1">
                                {pwd.client.name}
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {pwd.roleAccess?.map((r, idx) => (
                                <span key={idx} className="px-2 py-0.5 bg-[var(--primary-soft)] text-[var(--primary)] rounded-full text-[10px] font-semibold">
                                  {r.role.replace(/_/g, ' ')}
                                </span>
                              ))}
                              {(pwd.userAccess?.length || 0) > 0 && (
                                <span className="px-2 py-0.5 bg-sky-500/12 text-sky-500 rounded-full text-[10px] font-semibold">
                                  +{pwd.userAccess.length} user{pwd.userAccess.length > 1 ? 's' : ''}
                                </span>
                              )}
                              {(pwd.roleAccess?.length || 0) === 0 && (pwd.userAccess?.length || 0) === 0 && (
                                <span className="text-[11px] text-amber-500 italic">No access assigned</span>
                              )}
                            </div>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenModal(pwd)}
                                className="p-1.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--primary)] transition-colors cursor-pointer"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              {user.role === 'SUPER_ADMIN' && (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(pwd)}
                                  className="p-1.5 rounded-lg bg-red-500/10 text-[var(--danger)] hover:bg-red-500/20 transition-colors cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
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

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm overflow-y-auto" role="dialog" aria-modal="true">
          <div className="glass-panel rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto my-4 animate-slide-up relative">
            <div className="p-6 border-b border-[var(--glass-border)] flex items-center justify-between sticky top-0 bg-[var(--bg-card)] z-10">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--primary)]">
                  Credential Manager
                </span>
                <h2 className="text-base font-bold text-[var(--text-primary)] mt-0.5 flex items-center gap-2">
                  {editingId ? 'Edit Credential & Access' : 'Add New Shared Credential'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">Platform Name *</label>
                  <input
                    type="text"
                    required
                    value={platformName}
                    onChange={(e) => setPlatformName(e.target.value)}
                    placeholder="e.g. Canva Pro"
                    className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl px-3.5 py-2.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">Website URL</label>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://canva.com"
                    className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl px-3.5 py-2.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">Username / Email *</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl px-3.5 py-2.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--primary)] outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Password {editingId ? '(blank = keep current)' : '*'}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setPassword(generateStrongPassword(16));
                        setShowModalPassword(true);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>Generate</span>
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showModalPassword ? 'text' : 'password'}
                      required={!editingId}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={editingId ? '••••••••••••' : 'Enter or generate password'}
                      className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl pl-3.5 pr-9 py-2.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--primary)] outline-none font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowModalPassword(!showModalPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showModalPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                        <div className={`h-full ${strength.colorClass} transition-all`} style={{ width: `${strength.pct}%` }} />
                      </div>
                      <span className={`text-[10px] font-bold ${strength.textClass}`}>{strength.label}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl px-3 py-2.5 text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                  >
                    {PASSWORD_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">Linked Client (Optional)</label>
                  <select
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl px-3 py-2.5 text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                  >
                    <option value="">Internal / All Studio</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">Expiry Date (Optional)</label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl px-3.5 py-2.5 text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                  />
                </div>

                <div className="flex items-end gap-4 pb-1">
                  <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] flex-1">
                    <input
                      type="checkbox"
                      checked={twoFactorEnabled}
                      onChange={(e) => setTwoFactorEnabled(e.target.checked)}
                      className="rounded text-[var(--primary)]"
                    />
                    <span className="font-semibold text-[var(--text-primary)]">2FA Enabled</span>
                  </label>

                  {editingId && (
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl px-3 py-2.5 text-[var(--text-primary)] font-semibold"
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="DISABLED">Disabled</option>
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">Notes / Recovery Instructions</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional 2FA owner, billing seat info, or login instructions..."
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl p-3 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--primary)] outline-none resize-none"
                />
              </div>

              {/* Access Control Switcher */}
              <div className="border-t border-[var(--glass-border)] pt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-[var(--text-primary)]">Access Control</h3>
                    <p className="text-[11px] text-[var(--text-muted)]">Assign by job role or individual team member</p>
                  </div>

                  <div className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] gap-1">
                    <button
                      type="button"
                      onClick={() => setAccessTab('roles')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        accessTab === 'roles' ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      Roles ({selectedRoles.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAccessTab('users')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        accessTab === 'users' ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      Direct Users ({selectedUserIds.length})
                    </button>
                  </div>
                </div>

                {accessTab === 'roles' ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setSelectedRoles([...AVAILABLE_ROLES])}
                        className="font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                      >
                        Select All Roles
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedRoles([])}
                        className="font-semibold text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        Clear Roles
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {AVAILABLE_ROLES.map((role) => {
                        const checked = selectedRoles.includes(role);
                        return (
                          <label
                            key={role}
                            className={`flex items-center gap-2 cursor-pointer p-2 rounded-xl border transition-colors ${
                              checked
                                ? 'bg-[var(--primary-soft)] border-[var(--primary)]/30 text-[var(--primary)]'
                                : 'bg-[var(--bg-subtle)] border-[var(--glass-border)] text-[var(--text-secondary)]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRole(role)}
                              className="rounded text-[var(--primary)]"
                            />
                            <span className="text-[11px] font-medium truncate">{role.replace(/_/g, ' ')}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {employees.map((emp) => {
                      const checked = selectedUserIds.includes(emp.id);
                      return (
                        <label
                          key={emp.id}
                          className={`flex items-center gap-2 cursor-pointer p-2 rounded-xl border transition-colors ${
                            checked
                              ? 'bg-[var(--primary-soft)] border-[var(--primary)]/30 text-[var(--primary)]'
                              : 'bg-[var(--bg-subtle)] border-[var(--glass-border)] text-[var(--text-secondary)]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleUserAccess(emp.id)}
                            className="rounded text-[var(--primary)]"
                          />
                          <div className="min-w-0">
                            <span className="text-[11px] font-semibold block truncate">{emp.name}</span>
                            <span className="text-[10px] opacity-75 block truncate">{emp.role?.replace(/_/g, ' ')}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-t border-[var(--glass-border)] pt-5 flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white keep-white hover:opacity-95 transition-opacity disabled:opacity-50 shadow-[var(--shadow-sm)] cursor-pointer"
                >
                  {submitting ? 'Saving...' : editingId ? 'Update Credential' : 'Save Credential'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Reveal Verification Modal */}
      {verifyModalOpen && revealTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="glass-panel rounded-3xl w-full max-w-md overflow-hidden animate-slide-up relative">
            <button
              type="button"
              onClick={() => setVerifyModalOpen(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="p-6 border-b border-[var(--glass-border)]">
              <div className="flex items-center gap-2 text-[var(--primary)] mb-1">
                <ShieldCheck className="w-5 h-5" />
                <span className="text-[11px] font-bold uppercase tracking-wider">Security Verification</span>
              </div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Reveal {revealTarget.platformName}</h2>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Confirm your admin login password to decrypt this credential.
              </p>
            </div>
            <form onSubmit={handleVerifyReveal} className="p-6 space-y-4">
              {verifyError && (
                <div role="alert" className="p-3 bg-red-500/10 border border-red-500/25 rounded-xl flex items-center gap-2 text-[var(--danger)] text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{verifyError}</span>
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Admin Login Password
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                  autoFocus
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl px-4 py-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)]"
                  placeholder="Enter login password..."
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setVerifyModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={verifying || !loginPassword}
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white keep-white disabled:opacity-50 cursor-pointer"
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
