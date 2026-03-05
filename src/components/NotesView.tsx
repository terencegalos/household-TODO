'use client';

import { useState } from 'react';
import { Note } from '@/types';
import { useApp } from '@/contexts/AppContext';

export default function NotesView() {
  const { state, dispatch, currentUser } = useApp();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Note | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');

  const filtered = state.notes.filter(n =>
    search === '' ||
    n.title.toLowerCase().includes(search.toLowerCase()) ||
    n.content.toLowerCase().includes(search.toLowerCase())
  );

  const handleSaveNew = () => {
    if (!newTitle.trim()) return;
    const now = new Date().toISOString();
    dispatch({ type: 'ADD_NOTE', note: { id: crypto.randomUUID(), userId: currentUser.id, title: newTitle, content: newContent, createdAt: now, updatedAt: now } });
    setNewTitle('');
    setNewContent('');
    setShowNew(false);
  };

  const handleSaveEdit = () => {
    if (!editing || !editing.title.trim()) return;
    dispatch({ type: 'UPDATE_NOTE', note: { ...editing, updatedAt: new Date().toISOString() } });
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this note?')) dispatch({ type: 'DELETE_NOTE', id });
  };

  return (
    <div className="space-y-4 fade-in">
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-400 to-orange-500 rounded-3xl p-4 text-white shadow-[var(--shadow-lg)]">
        <h2 className="font-bold text-lg">📝 Notes</h2>
        <p className="text-sm opacity-80 mt-0.5">{state.notes.length} note{state.notes.length !== 1 ? 's' : ''} saved</p>
      </div>

      {/* Search */}
      <div className="relative">
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" aria-hidden="true" fill="none" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2"/><path d="M21 21l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
        <input
          type="search"
          placeholder="Search your notes…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-[var(--color-surface)] border border-[var(--color-border-light)] dark:border-gray-800 rounded-2xl pl-10 pr-4 py-3 text-base text-[var(--color-text)] placeholder-[var(--color-text-muted)] outline-none shadow-[var(--shadow-xs)]"
          aria-label="Search notes"
        />
      </div>

      {/* New note form */}
      {showNew ? (
        <div className="slide-up bg-[var(--color-surface)] rounded-3xl p-4 shadow-[var(--shadow-md)] border border-amber-200 dark:border-amber-800 space-y-3" role="region" aria-label="New note form">
          <label htmlFor="new-note-title" className="sr-only">Note title</label>
          <input
            id="new-note-title"
            type="text"
            placeholder="Give your note a title…"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            className="w-full bg-[var(--color-surface-raised)] rounded-xl px-4 py-3 text-base text-[var(--color-text)] placeholder-[var(--color-text-muted)] outline-none font-semibold"
            autoFocus
          />
          <label htmlFor="new-note-content" className="sr-only">Note content</label>
          <textarea
            id="new-note-content"
            placeholder="Write your note here. You can jot down reminders, instructions, or anything you need to remember."
            value={newContent}
            onChange={e => setNewContent(e.target.value)}
            rows={7}
            className="w-full bg-[var(--color-surface-raised)] rounded-xl px-4 py-3 text-base text-[var(--color-text)] placeholder-[var(--color-text-muted)] outline-none resize-none"
          />
          <div className="flex gap-2">
            <button onClick={handleSaveNew} disabled={!newTitle.trim()} className="flex-1 bg-amber-500 disabled:opacity-40 text-white py-3.5 rounded-xl font-bold text-base hover:bg-amber-600 active:scale-[0.98] transition-all">
              💾 Save Note
            </button>
            <button onClick={() => setShowNew(false)} className="px-5 py-3.5 rounded-xl bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] font-semibold hover:bg-[var(--color-primary-lighter)]">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowNew(true)}
          className="w-full bg-[var(--color-surface)] border-2 border-dashed border-amber-300 dark:border-amber-700 rounded-3xl py-5 text-amber-500 dark:text-amber-400 font-bold text-base hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-all flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-7-7h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
          Write a New Note
        </button>
      )}

      {/* Notes list */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-[var(--color-text-muted)]" role="status">
          <div className="text-5xl mb-3" aria-hidden="true">📓</div>
          <p className="font-bold text-base">No notes yet</p>
          <p className="text-sm mt-1">Tap <strong>+ Write a New Note</strong> above to get started!</p>
        </div>
      ) : (
        <div className="space-y-3" role="list" aria-label="Notes">
          {filtered.map(note => {
            const author = state.users.find(u => u.id === note.userId);
            const isEditing = editing?.id === note.id;
            return (
              <article
                key={note.id}
                role="listitem"
                className="card-hover bg-[var(--color-surface)] rounded-3xl p-4 shadow-[var(--shadow-sm)] border border-[var(--color-border-light)] dark:border-gray-800"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <label htmlFor={`edit-title-${note.id}`} className="sr-only">Note title</label>
                    <input
                      id={`edit-title-${note.id}`}
                      type="text"
                      value={editing.title}
                      onChange={e => setEditing({ ...editing, title: e.target.value })}
                      className="w-full bg-[var(--color-surface-raised)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder-[var(--color-text-muted)] font-semibold outline-none"
                    />
                    <label htmlFor={`edit-content-${note.id}`} className="sr-only">Note content</label>
                    <textarea
                      id={`edit-content-${note.id}`}
                      value={editing.content}
                      onChange={e => setEditing({ ...editing, content: e.target.value })}
                      rows={5}
                      className="w-full bg-[var(--color-surface-raised)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder-[var(--color-text-muted)] outline-none resize-none"
                    />
                    <div className="flex gap-2">
                      <button onClick={handleSaveEdit} className="flex-1 bg-amber-500 text-white py-2 rounded-xl text-sm font-semibold hover:bg-amber-600">
                        💾 Save
                      </button>
                      <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] text-sm hover:bg-[var(--color-primary-lighter)]">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h4 className="font-bold text-base leading-tight text-[var(--color-text)]">{note.title}</h4>
                      <div className="flex gap-1 shrink-0" role="group" aria-label={`Actions for ${note.title}`}>
                        <button onClick={() => setEditing(note)} className="touch-xs flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-950 text-amber-500 text-sm font-semibold" aria-label={`Edit note: ${note.title}`}>
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                        <button onClick={() => handleDelete(note.id)} className="touch-xs flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-950 text-[var(--color-danger)] text-sm font-semibold" aria-label={`Delete note: ${note.title}`}>
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                        </button>
                      </div>
                    </div>
                    {/* Task association */}
                    {note.taskId && (
                      <span className="text-xs bg-indigo-50 dark:bg-indigo-950 text-[var(--color-primary)] px-2 py-0.5 rounded-full mb-2 inline-flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M10.172 13.828a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.102 1.101" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
                        Linked to task
                      </span>
                    )}
                    <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap line-clamp-6">{note.content}</p>
                    <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[var(--color-border-light)] dark:border-gray-800">
                      <span className="text-base" aria-hidden="true">{author?.avatar ?? '👤'}</span>
                      <span className="text-xs text-[var(--color-text-muted)]">{author?.name.split(' ')[0]} · {new Date(note.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
