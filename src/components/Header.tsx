'use client';

import { useRef, useState, useEffect, useCallback, type ChangeEvent } from 'react';
import { useApp } from '@/contexts/AppContext';
import AdminAccountsModal from './AdminAccountsModal';

const VIEW_TITLES: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: 'Home',           subtitle: 'Your household at a glance' },
  tasks:     { title: 'My Tasks',        subtitle: 'View and manage all tasks'  },
  schedule:  { title: 'Calendar',        subtitle: 'See tasks by date'          },
  notes:     { title: 'Notes',           subtitle: 'Your reminders and thoughts'},
  activity:  { title: 'Recent Updates',  subtitle: "What's been happening"    },
};

export default function Header() {
  const { state, dispatch, currentUser, logout, refreshData } = useApp();
  const meta = VIEW_TITLES[state.view] ?? VIEW_TITLES.dashboard;
  const [showMenu, setShowMenu] = useState(false);
  const [showAccounts, setShowAccounts] = useState(false);
  const [menuMessage, setMenuMessage] = useState('');
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const isAdmin = currentUser.role === 'admin';

  // Close dropdowns on Escape key
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setShowMenu(false);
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
        body: JSON.stringify({ payload }),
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
            className="touch-xs p-2 rounded-xl text-[var(--color-text-muted)] hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-[var(--color-text)]"
            aria-label={state.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {state.darkMode ? (
              // Sun icon
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2"/>
                <path d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            ) : (
              // Moon icon
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
          </button>

          {/* ⋮ menu: export + logout */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setShowMenu(m => !m)}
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
                  <button role="menuitem" onClick={() => handleExport('json')} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm hover:bg-[var(--color-primary-lighter)] dark:hover:bg-indigo-950 text-[var(--color-text-secondary)]">
                    Export as JSON
                  </button>
                  <button role="menuitem" onClick={() => handleExport('csv')} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm hover:bg-[var(--color-primary-lighter)] dark:hover:bg-indigo-950 text-[var(--color-text-secondary)]">
                    Export as CSV
                  </button>
                  {isAdmin && (
                    <button
                      role="menuitem"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm hover:bg-[var(--color-primary-lighter)] dark:hover:bg-indigo-950 text-[var(--color-text-secondary)]"
                    >
                      Import tasks (JSON)
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      role="menuitem"
                      onClick={() => { setShowMenu(false); setShowAccounts(true); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm hover:bg-[var(--color-primary-lighter)] dark:hover:bg-indigo-950 text-[var(--color-text-secondary)]"
                    >
                      Manage accounts
                    </button>
                  )}
                  <div className="border-t border-[var(--color-border)] my-1" role="separator" />
                  <button
                    role="menuitem"
                    onClick={() => { setShowMenu(false); logout(); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm hover:bg-red-50 dark:hover:bg-red-950 text-[var(--color-danger)]"
                  >
                    Sign out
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

          {/* Signed-in user badge */}
          <div
            className="flex items-center gap-2 bg-[var(--color-primary-lighter)] dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 px-3 py-1.5 rounded-full"
            aria-label={`Signed in as ${currentUser.name}`}
          >
            <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-[10px] font-bold text-white shrink-0" aria-hidden="true">
              {currentUser.name[0].toUpperCase()}
            </span>
            <span className="text-xs font-semibold text-[var(--color-primary)] max-w-20 truncate">{currentUser.name.split(' ')[0]}</span>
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
