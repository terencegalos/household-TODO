'use client';

import { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import type { User } from '@/types';

interface UserWithPin extends User { requiresPin?: boolean; }

export default function Login() {
  const { login } = useApp();
  const [users, setUsers] = useState<UserWithPin[]>([]);
  const [selected, setSelected] = useState<UserWithPin | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    fetch('/api/auth/users')
      .then(r => r.json())
      .then(data => { setUsers(data); setFetching(false); })
      .catch(() => setFetching(false));
  }, []);

  const handleSelect = (user: UserWithPin) => {
    setSelected(user);
    setPin('');
    setError('');
    if (!user.requiresPin) {
      // Auto-login immediately
      doLogin(user.id, '');
    }
  };

  const doLogin = async (userId: string, pinVal: string) => {
    setLoading(true);
    setError('');
    const err = await login(userId, pinVal);
    if (err) {
      setError(err);
      setLoading(false);
    }
    // on success AppProvider updates loggedIn, this component disappears
  };

  if (fetching) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-gray-900 dark:to-gray-950">
        <div className="text-3xl animate-pulse">🏠</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900 px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-7xl mb-3" aria-hidden="true">🏠</div>
          <h1 className="text-3xl font-bold text-[var(--color-primary)]">HouseKeeper</h1>
          <p className="text-[var(--color-text-muted)] mt-1">Who is using the app today?</p>
        </div>

        {!selected ? (
          // User selection
          <div className="space-y-3" role="list" aria-label="Select a user to sign in">
            {users.map(user => (
              <button
                key={user.id}
                onClick={() => handleSelect(user)}
                role="listitem"
                className="w-full flex items-center gap-4 bg-[var(--color-surface)] rounded-2xl px-5 py-4 shadow-[var(--shadow-md)] border-2 border-transparent hover:border-[var(--color-primary-light)] transition-all active:scale-[0.98]"
                aria-label={`Sign in as ${user.name}${user.requiresPin ? ', PIN required' : ''}`}
              >
                <span className="text-4xl" aria-hidden="true">{user.avatar}</span>
                <div className="flex-1 text-left">
                  <div className="text-lg font-bold text-[var(--color-text)]">{user.name}</div>
                  <div className="text-sm text-[var(--color-text-muted)] capitalize">{user.role}{user.requiresPin ? ' · 🔒 PIN required' : ''}</div>
                </div>
                <svg className="w-5 h-5 text-[var(--color-primary-light)]" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            ))}
          </div>
        ) : selected.requiresPin ? (
          // PIN entry
          <div className="slide-up bg-[var(--color-surface)] rounded-3xl p-6 shadow-[var(--shadow-xl)]">
            <button onClick={() => setSelected(null)} className="text-sm text-[var(--color-primary)] mb-4 flex items-center gap-1 font-medium" aria-label="Go back to user selection">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              Back
            </button>
            <div className="text-center mb-6">
              <div className="text-5xl mb-2" aria-hidden="true">{selected.avatar}</div>
              <div className="text-xl font-bold text-[var(--color-text)]">{selected.name}</div>
              <div className="text-sm text-[var(--color-text-muted)] mt-1" id="pin-label">Enter your 4-digit PIN</div>
            </div>

            {/* PIN dots display */}
            <div className="flex justify-center gap-4 mb-6" role="img" aria-label={`${pin.length} of 4 digits entered`}>
              {[0,1,2,3].map(i => (
                <div key={i} className={`w-4 h-4 rounded-full border-2 transition-all ${pin.length > i ? 'bg-[var(--color-primary)] border-[var(--color-primary)] scale-110' : 'border-gray-300 dark:border-gray-600'}`} />
              ))}
            </div>

            {/* Number pad */}
            <div className="grid grid-cols-3 gap-3 mb-4" role="group" aria-labelledby="pin-label">
              {['1','2','3','4','5','6','7','8','9','','0','⌫'].map((k, i) => (
                <button
                  key={i}
                  disabled={k === '' || loading}
                  onClick={() => {
                    if (k === '⌫') {
                      setPin(p => p.slice(0, -1));
                      setError('');
                    } else if (k && pin.length < 4) {
                      const next = pin + k;
                      setPin(next);
                      if (next.length === 4) doLogin(selected.id, next);
                    }
                  }}
                  aria-label={k === '⌫' ? 'Delete last digit' : k === '' ? undefined : `Digit ${k}`}
                  className={`h-14 rounded-2xl text-xl font-bold transition-all active:scale-90 ${
                    k === '' ? 'invisible' :
                    k === '⌫' ? 'bg-gray-100 dark:bg-gray-700 text-[var(--color-text-muted)]' :
                    'bg-[var(--color-primary-lighter)] text-[var(--color-primary)] hover:bg-indigo-100 dark:hover:bg-indigo-900'
                  }`}
                >
                  {loading && k === '⌫' ? (
                    <svg className="w-5 h-5 mx-auto animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                  ) : k}
                </button>
              ))}
            </div>

            {/* Error with aria-live for screen readers */}
            <div aria-live="assertive" aria-atomic="true">
              {error && (
                <p className="fade-in text-center text-[var(--color-danger)] text-sm font-semibold bg-[var(--color-danger-light)] py-2 rounded-xl flex items-center justify-center gap-2">
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/><path d="M12 8v4m0 4h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
                  {error}
                </p>
              )}
            </div>
          </div>
        ) : (
          // Auto-logging in (no PIN)
          <div className="text-center text-[var(--color-text-muted)]" role="status" aria-live="polite">
            <div className="text-4xl animate-pulse" aria-hidden="true">{selected.avatar}</div>
            <p className="mt-2">Signing you in…</p>
          </div>
        )}
      </div>
    </div>
  );
}
