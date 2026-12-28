'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  Target,
  Users,
  TrendingUp,
  LogOut,
  FolderOpen,
  Settings,
  BarChart2,
  History,
  Lock,
  Database,
  Briefcase,
  Archive,
  Menu,
  X,
} from 'lucide-react';
import { ThemeToggle } from './ThemeProvider';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [hasPasswords, setHasPasswords] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        setUser(parsed);
      } catch {
        localStorage.removeItem('user');
        router.push('/login');
        return;
      }

      fetch('/api/auth/me')
        .then((res) => {
          if (res.ok) return res.json();
          if (res.status === 401 || res.status === 403) {
            localStorage.removeItem('user');
            router.push('/login');
          }
          return null;
        })
        .then((freshUser) => {
          if (freshUser && freshUser.id) {
            setUser(freshUser);
            localStorage.setItem('user', JSON.stringify(freshUser));
          }
        })
        .catch(() => {});

      fetch('/api/passwords')
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (Array.isArray(data) && data.length > 0) {
            setHasPasswords(true);
          }
        })
        .catch(() => {});

      fetch('/api/auth/ping', { method: 'POST' }).catch(() => {});
      const interval = setInterval(() => {
        fetch('/api/auth/ping', { method: 'POST' }).catch(() => {});
      }, 60000);

      return () => clearInterval(interval);
    }
  }, [router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      localStorage.removeItem('user');
      router.push('/login');
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  if (!user) return null;

  const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(user.role);

  const workspaceItems = [
    { name: 'My Log Sheet', path: '/', icon: <FileText className="w-[18px] h-[18px]" /> },
    { name: 'Target OKRs', path: '/okrs', icon: <Target className="w-[18px] h-[18px]" /> },
    { name: 'Asset Vault', path: '/assets', icon: <Briefcase className="w-[18px] h-[18px]" /> },
    { name: 'My Reports', path: '/reports', icon: <BarChart2 className="w-[18px] h-[18px]" /> },
    ...(hasPasswords || isAdmin
      ? [{ name: 'Password Vault', path: '/passwords', icon: <Lock className="w-[18px] h-[18px]" /> }]
      : []),
    { name: 'Work History', path: '/history', icon: <History className="w-[18px] h-[18px]" /> },
    { name: 'Profile Settings', path: '/profile', icon: <Settings className="w-[18px] h-[18px]" /> },
  ];

  const adminItems = isAdmin
    ? [
        { name: 'Admin Dashboard', path: '/admin', icon: <LayoutDashboard className="w-[18px] h-[18px]" /> },
        { name: 'Team Members', path: '/admin/users', icon: <Users className="w-[18px] h-[18px]" /> },
        { name: 'Clients & Projects', path: '/admin/projects', icon: <FolderOpen className="w-[18px] h-[18px]" /> },
        { name: 'OKR Management', path: '/admin/okrs', icon: <Target className="w-[18px] h-[18px]" /> },
        { name: 'Reports Panel', path: '/admin/reports', icon: <TrendingUp className="w-[18px] h-[18px]" /> },
        { name: 'Password Manager', path: '/admin/passwords', icon: <Lock className="w-[18px] h-[18px]" /> },
        { name: 'Database Backups', path: '/admin/backups', icon: <Database className="w-[18px] h-[18px]" /> },
        { name: 'Asset Inventory', path: '/admin/assets', icon: <Archive className="w-[18px] h-[18px]" /> },
      ]
    : [];

  const renderNavContent = (isDrawer = false) => (
    <>
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-[var(--glass-border)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] flex items-center justify-center p-1.5 shadow-[var(--shadow-sm)] flex-shrink-0">
            <img src="/icon.png" alt="Creative Hub" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-[15px] tracking-tight text-[var(--text-primary)] leading-tight truncate">
              Creative Hub
            </h1>
            <p className="text-[11px] text-[var(--text-muted)] font-medium leading-tight mt-0.5 truncate">
              Productivity Suite
            </p>
          </div>
        </div>
        {isDrawer && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* User Card */}
      <div className="mx-3.5 mt-3.5 mb-2 p-3 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] flex items-center gap-3">
        {user.profilePictureUrl ? (
          <img
            src={user.profilePictureUrl}
            alt={user.name || 'Profile'}
            className="w-9 h-9 rounded-full object-cover ring-1 ring-[var(--glass-border-h)] flex-shrink-0"
          />
        ) : (
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[var(--primary)] to-[var(--secondary)] flex items-center justify-center font-bold text-white text-xs flex-shrink-0 keep-white">
            {user.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate leading-tight">
            {user.name}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5 capitalize truncate">
            {user.role?.toLowerCase().replace('_', ' ')}
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary Navigation" className="flex-1 px-3 py-2 space-y-5 overflow-y-auto">
        <div>
          <div className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider px-3 mb-1.5">
            Workspace
          </div>
          <div className="space-y-0.5">
            {workspaceItems.map((item) => {
              const active = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] transition-all ${
                    active
                      ? 'bg-[var(--primary-soft)] text-[var(--primary)] font-semibold'
                      : 'text-[var(--text-secondary)] font-medium hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className={active ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.name}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {adminItems.length > 0 && (
          <div>
            <div className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider px-3 mb-1.5">
              Administration
            </div>
            <div className="space-y-0.5">
              {adminItems.map((item) => {
                const active = pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className={`flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] transition-all ${
                      active
                        ? 'bg-[var(--primary-soft)] text-[var(--primary)] font-semibold'
                        : 'text-[var(--text-secondary)] font-medium hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className={active ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Theme Switcher & Sign Out Footer */}
      <div className="p-3.5 border-t border-[var(--glass-border)] space-y-2.5">
        <ThemeToggle variant="segmented" />
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--danger)] bg-red-500/8 hover:bg-red-500/14 border border-red-500/15 transition-all cursor-pointer active:scale-[0.98]"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile / Tablet Hamburger Trigger */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation menu"
        className="lg:hidden fixed top-3 left-3 z-40 w-10 h-10 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-xl shadow-[var(--shadow-sm)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--glass-border-h)] active:scale-95 transition-all cursor-pointer print:hidden"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Desktop Apple Vibrancy Sidebar */}
      <aside
        style={{ background: 'var(--glass-sidebar)' }}
        className="hidden lg:flex w-[264px] flex-shrink-0 flex-col border-r border-[var(--glass-border)] backdrop-blur-2xl h-screen sticky top-0 z-20 print:hidden"
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex print:hidden" role="dialog" aria-modal="true" aria-label="Workspace Navigation">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
          />
          <aside
            style={{ background: 'var(--glass-sidebar)' }}
            className="relative z-10 w-[280px] max-w-[84vw] h-full flex flex-col border-r border-[var(--glass-border)] backdrop-blur-2xl shadow-[var(--shadow-modal)] animate-slide-up"
          >
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
