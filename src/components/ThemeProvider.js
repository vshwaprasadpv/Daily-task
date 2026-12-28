'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'creative-hub-theme';

const ThemeContext = createContext({
  theme: 'dark',
  setTheme: () => {},
  toggleTheme: () => {},
  mounted: false,
});

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState('dark');
  const [mounted, setMounted] = useState(false);

  const applyTheme = (nextTheme) => {
    const resolved = nextTheme === 'light' ? 'light' : 'dark';
    setThemeState(resolved);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', resolved);
      document.documentElement.style.colorScheme = resolved;
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', resolved === 'light' ? '#f5f5f7' : '#09090b');
      }
    }
    try {
      localStorage.setItem(STORAGE_KEY, resolved);
    } catch {
      // Ignore storage failures in private browsing
    }
  };

  useEffect(() => {
    let initial = 'dark';
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        initial = saved;
      } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
        initial = 'light';
      }
    } catch {
      // Fallback to dark
    }
    applyTheme(initial);
    setMounted(true);
  }, []);

  const setTheme = (next) => applyTheme(next);
  const toggleTheme = () => applyTheme(theme === 'dark' ? 'light' : 'dark');

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, mounted }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

/**
 * Apple-inspired segmented Light / Dark appearance switcher.
 */
export function ThemeToggle({ variant = 'segmented', className = '' }) {
  const { theme, setTheme, toggleTheme, mounted } = useTheme();
  const isLight = mounted ? theme === 'light' : false;

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        className={`inline-flex items-center justify-center gap-2 rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-xl px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-[var(--shadow-sm)] hover:border-[var(--glass-border-h)] active:scale-[0.97] transition-all cursor-pointer ${className}`}
      >
        {isLight ? <Moon className="w-3.5 h-3.5 text-[var(--primary)]" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
        <span>{isLight ? 'Dark' : 'Light'}</span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Appearance theme"
      className={`grid grid-cols-2 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] ${className}`}
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-pressed={isLight}
        className={`flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
          isLight
            ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        }`}
      >
        <Sun className={`w-3.5 h-3.5 ${isLight ? 'text-amber-500' : ''}`} />
        <span>Light</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-pressed={!isLight}
        className={`flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
          !isLight
            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        }`}
      >
        <Moon className={`w-3.5 h-3.5 ${!isLight ? 'text-[var(--primary-light)]' : ''}`} />
        <span>Dark</span>
      </button>
    </div>
  );
}
