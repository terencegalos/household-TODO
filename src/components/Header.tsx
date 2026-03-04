'use client';

import { useRef, useState, useEffect, useCallback, type ChangeEvent } from 'react';
import { useApp } from '@/contexts/AppContext';
import AdminAccountsModal from './AdminAccountsModal';

const VIEW_TITLES: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: '🏠 Home',           subtitle: 'Your household at a glance' },
  tasks:     { title: '✅ My Tasks',        subtitle: 'View and manage all tasks'  },
  schedule:  { title: '📅 Calendar',        subtitle: 'See tasks by date'          },
  notes:     { title: '📝 Notes',           subtitle: 'Your reminders and thoughts'},
  activity:  { title: '💬 Recent Updates',  subtitle: "What's been happening"    },
};

export default function Header() {
  const { state, dispatch, currentUser, logout, refreshData } = useApp();
  const meta = VIEW_TITLES[state.view] ?? VIEW_TITLES.dashboard;
  const [showMenu, setShowMenu] = useState(false);
  const [showUserPicker, setShowUserPicker] = useState(false);
  const [showAccounts, setShowAccounts] = useState(false);
  const [menuMessage, setMenuMessage] = useState('');
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const userPickerRef = useRef<HTMLDivElement>(null);
  const isAdmin = currentUser.role === 'admin';

  // Close dropdowns on Escape key
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setShowMenu(false);
      setShowUserPicker(false);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleExport = (format: 'json' | 'csv') => {
    window.open(`/api/export?format=${format}`, '_blank');
    setShowMenu(false);
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImporting(true);
    setMenuMessage('');
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      const res = await fetch('/api/tasks/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actorId: currentUser.id, payload }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMenuMessage((body as { error?: string }).error ?? 'Import failed.');
      } else {
        await refreshData();
        const imported = (body as { imported?: number }).imported ?? 0;
        setMenuMessage(`Imported ${imported} task${imported === 1 ? '' : 's'}.`);
      }
    } catch {
      setMenuMessage('Invalid JSON file.');
    } finally {
      setImporting(false);
      setShowMenu(false);
    }
  };

  return (
    <>
    {/* Skip to main content — accessibility shortcut */}
    <a href="#main-content" className="sr-skip-link">Skip to main content</a>

    <header className="sticky top-0 z-40 glass bg-white/95 dark:bg-gray-950/95 border-b border-[var(--color-border)] shadow-[var(--shadow-sm)]">
      <div className="max-w-2xl mx-auto flex items-center justify-between px-4 h-16">
        {/* View title */}
        <div>
          <h1 className="font-bold text-[var(--color-primary)] text-lg leading-tight">{meta.title}</h1>
          <p className="text-xs text-[var(--color-text-muted)] leading-tight hidden sm:block">{meta.subtitle}</p>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-1" role="toolbar" aria-label="Header actions">
          {/* Dark/light mode toggle */}
          <button
            onClick={() => dispatch({ type: 'TOGGLE_DARK' })}
            className="touch-xs p-2.5 rounded-xl text-[var(--color-text-muted)] hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-[var(--color-text)] text-xl"
            aria-label={state.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {state.darkMode ? '☀️' : '🌙'}
          </button>

          {/* ⋮ menu: export + logout */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => { setShowMenu(m => !m); setShowUserPicker(false); }}
              className="touch-xs p-2.5 rounded-xl text-[var(--color-text-muted)] hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-[var(--color-text)] text-xl font-bold leading-none"
              aria-label="More options"
              aria-haspopup="true"
              aria-expanded={showMenu}
            >
              ⋮
            </button>
            {showMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} aria-hidden="true" />
                <div
                  className="scale-in absolute right-0 top-full mt-2 bg-[var(--color-surface)] rounded-2xl shadow-[var(--shadow-xl)] border border-[var(--color-border)] p-2 min-w-56 z-50"
                  role="menu"
                  aria-label="Options menu"
                >
                  <p className="text-xs text-[var(--color-text-muted)] px-3 py-1.5 font-semibold uppercase tracking-wide" role="presentation">Data tools</p>
                  <button role="menuitem" onClick={() => handleExport('json')} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm hover:bg-indigo-50 dark:hover:bg-indigo-950 text-[var(--color-text-secondary)]">
                    <span className="text-lg" aria-hidden="true">📦</span> Export as JSON
                  </button>
                  <button role="menuitem" onClick={() => handleExport('csv')} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm hover:bg-indigo-50 dark:hover:bg-indigo-950 text-[var(--color-text-secondary)]">
                    <span className="text-lg" aria-hidden="true">📊</span> Export as CSV
                  </button>
                  {isAdmin && (
                    <button
                      role="menuitem"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm hover:bg-indigo-50 dark:hover:bg-indigo-950 text-[var(--color-text-secondary)]"
                    >
                      <span className="text-lg" aria-hidden="true">📥</span> Import tasks (JSON)
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      role="menuitem"
                      onClick={() => { setShowMenu(false); setShowAccounts(true); }}
                      className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm hover:bg-indigo-50 dark:hover:bg-indigo-950 text-[var(--color-text-secondary)]"
                    >
                      <span className="text-lg" aria-hidden="true">👥</span> Manage accounts
                    </button>
                  )}
                  <div className="border-t border-[var(--color-border)] my-1" role="separator" />
                  <button
                    role="menuitem"
                    onClick={() => { setShowMenu(false); logout(); }}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm hover:bg-red-50 dark:hover:bg-red-950 text-[var(--color-danger)]"
                  >
                    <span className="text-lg" aria-hidden="true">🚪</span> Sign out
                  </button>
                </div>
              </>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleImportFile}
            aria-hidden="true"
            tabIndex={-1}
          />

          {/* Who am I — user picker (click-based, not hover) */}
          <div className="relative" ref={userPickerRef}>
            <button
              onClick={() => { setShowUserPicker(p => !p); setShowMenu(false); }}
              className="flex items-center gap-2 bg-[var(--color-primary-lighter)] border border-indigo-200 dark:border-indigo-800 px-3 py-2 rounded-full text-sm font-semibold text-[var(--color-primary)] hover:bg-indigo-100 dark:hover:bg-indigo-900"
              aria-label={`Current user: ${currentUser.name}. Click to switch users.`}
              aria-haspopup="listbox"
              aria-expanded={showUserPicker}
            >
              <span className="text-lg" aria-hidden="true">{currentUser.avatar}</span>
              <span className="max-w-24 truncate">{currentUser.name.split(' ')[0]}</span>
              <svg aria-hidden="true" className={`w-3 h-3 transition-transform ${showUserPicker ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 12 12"><path d="M3 5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
            {/* Dropdown — click to open (works on mobile) */}
            {showUserPicker && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowUserPicker(false)} aria-hidden="true" />
                <div
                  className="scale-in absolute right-0 top-full mt-2 bg-[var(--color-surface)] rounded-2xl shadow-[var(--shadow-xl)] border border-[var(--color-border)] p-2 min-w-52 z-50"
                  role="listbox"
                  aria-label="Select user"
                >
                  <p className="text-xs text-[var(--color-text-muted)] px-3 py-1.5 font-semibold uppercase tracking-wide" role="presentation">Who is using the app?</p>
                  {state.users.map(user => (
                    <button
                      key={user.id}
                      role="option"
                      aria-selected={user.id === state.currentUserId}
                      onClick={() => { dispatch({ type: 'SET_CURRENT_USER', userId: user.id }); setShowUserPicker(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm hover:bg-indigo-50 dark:hover:bg-indigo-950 transition-colors ${
                        user.id === state.currentUserId
                          ? 'bg-indigo-50 dark:bg-indigo-950 text-[var(--color-primary)] font-semibold'
                          : 'text-[var(--color-text-secondary)]'
                      }`}
                    >
                      <span className="text-xl" aria-hidden="true">{user.avatar}</span>
                      <div className="flex-1 text-left">
                        <div className="font-medium">{user.name}</div>
                        <div className="text-xs text-[var(--color-text-muted)] capitalize">{user.role}</div>
                      </div>
                      {user.id === state.currentUserId && (
                        <svg aria-hidden="true" className="w-5 h-5 text-[var(--color-primary)]" fill="none" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Search bar (tasks view only) */}
      {state.view === 'tasks' && (
        <div className="px-4 pb-3 max-w-2xl mx-auto">
          <div className="relative">
            <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" aria-hidden="true" fill="none" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2"/><path d="M21 21l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
            <input
              type="search"
              placeholder="Search tasks by name, tag or keyword…"
              value={state.searchQuery}
              onChange={e => dispatch({ type: 'SET_SEARCH', query: e.target.value })}
              className="w-full bg-gray-100 dark:bg-gray-800 rounded-2xl pl-10 pr-4 py-3 text-base text-[var(--color-text)] outline-none placeholder-[var(--color-text-muted)]"
              aria-label="Search tasks"
            />
          </div>
        </div>
      )}
    </header>

    {/* Status banner with aria-live for screen readers */}
    {(importing || menuMessage) && (
      <div className="max-w-2xl mx-auto px-4 pt-2" role="status" aria-live="polite">
        <div className="fade-in rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800 px-3 py-2 text-sm text-[var(--color-primary)] flex items-center gap-2">
          {importing && (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
          )}
          {importing ? 'Importing tasks…' : menuMessage}
        </div>
      </div>
    )}
    <AdminAccountsModal open={showAccounts} onClose={() => setShowAccounts(false)} />
    </>
  );
}
