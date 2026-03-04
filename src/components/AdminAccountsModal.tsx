'use client';

import { useEffect, useMemo, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import type { UserRole } from '@/types';

type Draft = {
  name: string;
  role: UserRole;
  avatar: string;
  color: string;
  pin: string;
  clearPin: boolean;
};

interface Props {
  open: boolean;
  onClose: () => void;
}

const emptyNew: Draft = {
  name: '',
  role: 'family',
  avatar: '👤',
  color: 'slate',
  pin: '',
  clearPin: false,
};

export default function AdminAccountsModal({ open, onClose }: Props) {
  const { state, currentUser, refreshData } = useApp();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [newUser, setNewUser] = useState<Draft>(emptyNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isAdmin = currentUser.role === 'admin';

  useEffect(() => {
    if (!open) return;
    const next: Record<string, Draft> = {};
    state.users.forEach(u => {
      next[u.id] = {
        name: u.name,
        role: u.role,
        avatar: u.avatar || '👤',
        color: u.color || 'slate',
        pin: '',
        clearPin: false,
      };
    });
    setDrafts(next);
    setNewUser(emptyNew);
    setError('');
  }, [open, state.users]);

  const users = useMemo(() => state.users, [state.users]);

  if (!open || !isAdmin) return null;

  const updateDraft = (id: string, patch: Partial<Draft>) => {
    setDrafts(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  };

  const saveUser = async (userId: string) => {
    const d = drafts[userId];
    if (!d?.name.trim()) {
      setError('Name is required.');
      return;
    }
    setBusy(true);
    setError('');
    const updates: Record<string, unknown> = {
      name: d.name.trim(),
      role: d.role,
      avatar: d.avatar.trim() || '👤',
      color: d.color.trim() || 'slate',
    };
    if (d.clearPin) updates.pin = null;
    else if (d.pin.trim()) updates.pin = d.pin.trim();

    const res = await fetch('/api/auth/manage', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actorId: currentUser.id, userId, updates }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError((body as { error?: string }).error ?? 'Failed to save user.');
      setBusy(false);
      return;
    }
    await refreshData();
    setBusy(false);
  };

  const deleteUser = async (userId: string, name: string) => {
    if (!confirm(`Delete ${name}? This cannot be undone.`)) return;
    setBusy(true);
    setError('');
    const res = await fetch('/api/auth/manage', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actorId: currentUser.id, userId }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError((body as { error?: string }).error ?? 'Failed to delete user.');
      setBusy(false);
      return;
    }
    await refreshData();
    setBusy(false);
  };

  const addUser = async () => {
    if (!newUser.name.trim()) {
      setError('New user name is required.');
      return;
    }
    setBusy(true);
    setError('');
    const res = await fetch('/api/auth/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actorId: currentUser.id,
        user: {
          name: newUser.name.trim(),
          role: newUser.role,
          avatar: newUser.avatar.trim() || '👤',
          color: newUser.color.trim() || 'slate',
          pin: newUser.pin.trim() || undefined,
        },
      }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError((body as { error?: string }).error ?? 'Failed to add user.');
      setBusy(false);
      return;
    }
    await refreshData();
    setNewUser(emptyNew);
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-2xl p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Manage Accounts</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Admin only — add, edit, remove users and reset PINs.</p>
          </div>
          <button onClick={onClose} className="touch-xs p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-300">✕</button>
        </div>

        {error && <p className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 px-3 py-2 text-sm">{error}</p>}

        <div className="space-y-3 mb-6">
          {users.map(user => {
            const draft = drafts[user.id];
            if (!draft) return null;
            const self = user.id === currentUser.id;
            return (
              <div key={user.id} className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 p-3">
                <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
                  <input value={draft.name} onChange={e => updateDraft(user.id, { name: e.target.value })} className="sm:col-span-2 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm" placeholder="Name" />
                  <input value={draft.avatar} onChange={e => updateDraft(user.id, { avatar: e.target.value })} className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm" placeholder="Avatar" maxLength={2} />
                  <input value={draft.color} onChange={e => updateDraft(user.id, { color: e.target.value })} className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm" placeholder="Color" />
                  <select value={draft.role} onChange={e => updateDraft(user.id, { role: e.target.value as UserRole })} className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm">
                    <option value="admin">Admin</option>
                    <option value="housekeeper">Housekeeper</option>
                    <option value="family">Family</option>
                  </select>
                  <input value={draft.pin} onChange={e => updateDraft(user.id, { pin: e.target.value, clearPin: false })} className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm" placeholder="New PIN (optional)" />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 justify-between">
                  <label className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2">
                    <input type="checkbox" checked={draft.clearPin} onChange={e => updateDraft(user.id, { clearPin: e.target.checked, pin: '' })} />
                    Remove PIN
                  </label>
                  <div className="flex gap-2">
                    <button disabled={busy} onClick={() => saveUser(user.id)} className="px-3 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white disabled:opacity-60">Save</button>
                    <button disabled={busy || self} onClick={() => deleteUser(user.id, user.name)} className="px-3 py-2 rounded-xl text-sm font-semibold bg-red-600 text-white disabled:opacity-40">Delete</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 p-3">
          <h3 className="text-sm font-bold text-indigo-700 dark:text-indigo-300 mb-2">Add Account</h3>
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
            <input value={newUser.name} onChange={e => setNewUser(s => ({ ...s, name: e.target.value }))} className="sm:col-span-2 rounded-xl bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-700 px-3 py-2 text-sm" placeholder="Full name" />
            <input value={newUser.avatar} onChange={e => setNewUser(s => ({ ...s, avatar: e.target.value }))} className="rounded-xl bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-700 px-3 py-2 text-sm" placeholder="Avatar" maxLength={2} />
            <input value={newUser.color} onChange={e => setNewUser(s => ({ ...s, color: e.target.value }))} className="rounded-xl bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-700 px-3 py-2 text-sm" placeholder="Color" />
            <select value={newUser.role} onChange={e => setNewUser(s => ({ ...s, role: e.target.value as UserRole }))} className="rounded-xl bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-700 px-3 py-2 text-sm">
              <option value="admin">Admin</option>
              <option value="housekeeper">Housekeeper</option>
              <option value="family">Family</option>
            </select>
            <input value={newUser.pin} onChange={e => setNewUser(s => ({ ...s, pin: e.target.value }))} className="rounded-xl bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-700 px-3 py-2 text-sm" placeholder="PIN (optional)" />
          </div>
          <div className="mt-2 flex justify-end">
            <button disabled={busy} onClick={addUser} className="px-3 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white disabled:opacity-60">Add User</button>
          </div>
        </div>
      </div>
    </div>
  );
}
