'use client';

import { useState } from 'react';
import { Task } from '@/types';
import { useApp } from '@/contexts/AppContext';
import { PriorityBadge, CategoryBadge } from './Badges';
import { getTaskStatusForDate, shiftDate } from '@/lib/taskSchedule';

const EMOJIS: { emoji: string; label: string }[] = [
  { emoji: '👍', label: 'Like' },
  { emoji: '❤️', label: 'Love' },
  { emoji: '🔥', label: 'Hot' },
  { emoji: '👏', label: 'Clap' },
  { emoji: '😂', label: 'Haha' },
  { emoji: '😮', label: 'Wow' },
];

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
}

export default function TaskCard({ task, onEdit }: TaskCardProps) {
  const { state, dispatch, currentUser, getUserById, getTaskComments } = useApp();
  const [showComments, setShowComments] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [commentText, setCommentText] = useState('');
  const comments = getTaskComments(task.id);
  const effectiveStatus = getTaskStatusForDate(task, state.selectedDate);

  const handleReact = (emoji: string, label: string) => {
    dispatch({ type: 'REACT_TASK', taskId: task.id, emoji, label, userId: currentUser.id });
    setShowReactionPicker(false);
    logActivity('reacted', `reacted ${emoji} to`);
  };

  const handleStatusChange = (status: Task['status']) => {
    const now = new Date().toISOString();
    const recurringDoneAt = new Date(`${state.selectedDate}T12:00:00`).toISOString();

    const updatedTask = task.recurring !== 'none'
      ? {
          ...task,
          status: status === 'done' ? 'pending' as Task['status'] : status,
          updatedAt: now,
          completedAt: status === 'done' ? recurringDoneAt : undefined,
        }
      : {
          ...task,
          status,
          updatedAt: now,
          completedAt: status === 'done' ? now : undefined,
        };

    dispatch({ type: 'UPDATE_TASK', task: updatedTask });
    dispatch({
      type: 'ADD_ACTIVITY',
      item: {
        id: crypto.randomUUID(),
        type: 'updated',
        taskId: task.id,
        taskTitle: task.title,
        userId: currentUser.id,
        detail: task.recurring !== 'none' && status === 'done' ? `completed for ${state.selectedDate}` : `changed status to ${status}`,
        createdAt: now,
      },
    });
  };

  const handleQuickReschedule = () => {
    const baseDate = task.dueDate || state.selectedDate;
    const nextDate = shiftDate(baseDate, 1);
    const now = new Date().toISOString();
    dispatch({ type: 'UPDATE_TASK', task: { ...task, dueDate: nextDate, updatedAt: now } });
    dispatch({
      type: 'ADD_ACTIVITY',
      item: {
        id: crypto.randomUUID(),
        type: 'updated',
        taskId: task.id,
        taskTitle: task.title,
        userId: currentUser.id,
        detail: `rescheduled to ${nextDate}`,
        createdAt: now,
      },
    });
  };

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    const now = new Date().toISOString();
    dispatch({ type: 'ADD_COMMENT', comment: { id: crypto.randomUUID(), taskId: task.id, userId: currentUser.id, text: commentText, createdAt: now, reactions: [] } });
    dispatch({ type: 'ADD_ACTIVITY', item: { id: crypto.randomUUID(), type: 'commented', taskId: task.id, taskTitle: task.title, userId: currentUser.id, detail: 'commented on', createdAt: now } });
    setCommentText('');
  };

  const handleDelete = () => {
    if (confirm(`Delete "${task.title}"?`)) {
      dispatch({ type: 'DELETE_TASK', id: task.id });
    }
  };

  const logActivity = (type: any, detail: string) => {
    dispatch({ type: 'ADD_ACTIVITY', item: { id: crypto.randomUUID(), type, taskId: task.id, taskTitle: task.title, userId: currentUser.id, detail, createdAt: new Date().toISOString() } });
  };

  const isAdmin = currentUser.role === 'admin';
  const isAssigned = task.assigneeIds.includes(currentUser.id);
  const canEdit = isAdmin || isAssigned;
  const isOverdue = effectiveStatus === 'overdue';

  return (
    <article
      className={`card-hover fade-in bg-[var(--color-surface)] rounded-3xl shadow-[var(--shadow-sm)] border overflow-hidden transition-all ${
        isOverdue ? 'border-red-300 dark:border-red-800' : 'border-[var(--color-border-light)] dark:border-gray-800'
      }`}
      aria-label={`Task: ${task.title}${isOverdue ? ', overdue' : ''}`}
    >
      {/* Priority indicator strip */}
      <div className={`h-1 w-full ${
        task.priority === 'urgent' ? 'bg-gradient-to-r from-red-500 to-rose-500' :
        task.priority === 'high'   ? 'bg-gradient-to-r from-orange-400 to-amber-400' :
        task.priority === 'medium' ? 'bg-gradient-to-r from-yellow-400 to-lime-400' :
        'bg-gradient-to-r from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-600'
      }`} aria-hidden="true" />

      <div className="p-4 space-y-3">
        {/* ── Title row ─────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className={`font-bold text-lg leading-tight ${effectiveStatus === 'done' ? 'line-through text-[var(--color-text-muted)]' : 'text-[var(--color-text)]'}`}>
              {task.title}
            </h3>
            {task.description && (
              <p className="text-sm text-[var(--color-text-secondary)] mt-1 line-clamp-2">{task.description}</p>
            )}
          </div>
          {canEdit && (
            <div className="flex gap-1 shrink-0" role="group" aria-label="Task actions">
              <button onClick={() => onEdit(task)} className="touch-xs flex items-center gap-1 px-2 py-1.5 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-950 text-[var(--color-primary)] text-sm font-semibold" title="Edit task" aria-label={`Edit task: ${task.title}`}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                <span className="hidden sm:inline">Edit</span>
              </button>
              <button onClick={handleDelete} className="touch-xs flex items-center gap-1 px-2 py-1.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-950 text-[var(--color-danger)] text-sm font-semibold" title="Delete task" aria-label={`Delete task: ${task.title}`}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          )}
        </div>

        {/* ── Badges row ────────────────────────────────────────────── */}
        <div className="flex flex-wrap gap-1.5">
          <CategoryBadge category={task.category} />
          <PriorityBadge priority={task.priority} />
          {task.recurring !== 'none' && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              {task.recurring}
            </span>
          )}
        </div>

        {/* ── Meta row (date, time estimate, assignees) ─────────── */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-text-muted)]">
          {task.dueDate && (
            <span className={`flex items-center gap-1 ${isOverdue ? 'text-[var(--color-danger)] font-semibold' : ''}`}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/><path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
              {new Date(task.dueDate + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </span>
          )}
          {task.timeEstimate && (
            <span className="flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2"/><path d="M12 7v5l3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
              {task.timeEstimate}m
            </span>
          )}
          <span className="flex items-center gap-1 ml-auto" aria-label={`Assigned to ${task.assigneeIds.length} people`}>
            {task.assigneeIds.map(uid => {
              const u = getUserById(uid);
              return u ? <span key={uid} title={u.name} aria-label={u.name}>{u.avatar}</span> : null;
            })}
          </span>
        </div>

        {/* ── Quick reschedule ──────────────────────────────────────── */}
        {canEdit && (
          <div className="flex flex-wrap gap-1.5">
            <button onClick={handleQuickReschedule} className="touch-xs px-2.5 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-indigo-50 dark:hover:bg-indigo-950 flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
              +1 Day
            </button>
          </div>
        )}

        {/* ── Tags ──────────────────────────────────────────────────── */}
        {task.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {task.tags.map(tag => (
              <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-[var(--color-primary)] font-medium">#{tag}</span>
            ))}
          </div>
        )}

        {/* ── Status toggle buttons ──────────────────────────────── */}
        {canEdit && (
          <div className="flex gap-1.5" role="radiogroup" aria-label="Task status">
            {(['pending', 'in-progress', 'done'] as Task['status'][]).map(s => (
              <button
                key={s}
                onClick={() => handleStatusChange(s)}
                role="radio"
                aria-checked={effectiveStatus === s}
                aria-label={`Mark as ${s}`}
                className={`flex-1 text-xs font-semibold py-2 rounded-xl transition-all ${
                  effectiveStatus === s
                    ? 'bg-[var(--color-primary)] text-white shadow-md scale-[1.03]'
                    : 'bg-gray-100 dark:bg-gray-800 text-[var(--color-text-secondary)] hover:bg-indigo-50 dark:hover:bg-indigo-950'
                }`}
              >
                {s === 'pending' ? '⏳ Pending' : s === 'in-progress' ? '🔄 In Progress' : task.recurring !== 'none' ? '✅ Done Today' : '✅ Done'}
              </button>
            ))}
          </div>
        )}

        {/* ── Reactions & Comments ───────────────────────────────── */}
        <div className="flex items-center gap-2 pt-3 border-t border-[var(--color-border-light)] dark:border-gray-800 relative">
          <div className="flex items-center gap-1 flex-1 flex-wrap" role="group" aria-label="Reactions">
            {task.reactions.map(r => {
              const myReaction = r.userIds.includes(currentUser.id);
              return (
                <button
                  key={r.emoji}
                  onClick={() => dispatch({ type: 'REACT_TASK', taskId: task.id, emoji: r.emoji, label: r.label, userId: currentUser.id })}
                  aria-label={`${r.label}: ${r.userIds.length} reaction${r.userIds.length !== 1 ? 's' : ''}${myReaction ? ' (you reacted)' : ''}`}
                  aria-pressed={myReaction}
                  className={`reaction-btn flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border transition-all ${
                    myReaction
                      ? 'bg-indigo-50 dark:bg-indigo-950 border-indigo-300 dark:border-indigo-600 text-[var(--color-primary)]'
                      : 'bg-gray-50 dark:bg-gray-800 border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-indigo-300'
                  }`}
                >
                  <span aria-hidden="true">{r.emoji}</span> {r.userIds.length}
                </button>
              );
            })}
            <button onClick={() => setShowReactionPicker(!showReactionPicker)} className="reaction-btn text-lg p-0.5 text-[var(--color-text-muted)] hover:text-yellow-500 rounded-full" title="Add reaction" aria-label="Add reaction" aria-expanded={showReactionPicker}>🙂</button>
          </div>

          <button
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-1.5 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] font-medium"
            aria-label={`${showComments ? 'Hide' : 'Show'} comments (${task.commentCount})`}
            aria-expanded={showComments}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            {task.commentCount > 0 ? `${task.commentCount}` : 'Comment'}
          </button>

          {showReactionPicker && (
            <div className="scale-in absolute bottom-10 left-0 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl shadow-[var(--shadow-xl)] p-2 flex gap-1 z-10" role="listbox" aria-label="Choose a reaction">
              {EMOJIS.map(e => (
                <button
                  key={e.emoji}
                  onClick={() => handleReact(e.emoji, e.label)}
                  role="option"
                  aria-label={e.label}
                  className="text-xl p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-transform hover:scale-125"
                >
                  {e.emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        {showComments && (
          <div className="mt-3 pt-3 border-t border-[var(--color-border-light)] dark:border-gray-800 space-y-3 fade-in" role="region" aria-label={`Comments for ${task.title}`}>
            {comments.map(c => {
              const author = getUserById(c.userId);
              return (
                <div key={c.id} className="flex gap-2">
                  <span className="text-lg shrink-0 mt-0.5" aria-hidden="true">{author?.avatar ?? '👤'}</span>
                  <div className="flex-1 bg-gray-50 dark:bg-gray-800 rounded-2xl px-3 py-2">
                    <div className="flex items-center gap-1 mb-0.5">
                      <span className="text-xs font-semibold text-[var(--color-text)]">{author?.name.split(' ')[0]}</span>
                      <span className="text-xs text-[var(--color-text-muted)]">{timeAgo(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-[var(--color-text-secondary)]">{c.text}</p>
                    <div className="flex gap-1 mt-1 flex-wrap">
                      {c.reactions.map(r => (
                        <button
                          key={r.emoji}
                          onClick={() => dispatch({ type: 'REACT_COMMENT', commentId: c.id, emoji: r.emoji, label: r.label, userId: currentUser.id })}
                          className="touch-xs text-xs px-1.5 py-0.5 rounded-full bg-white dark:bg-gray-700 border border-[var(--color-border)] hover:bg-indigo-50 dark:hover:bg-indigo-950"
                          aria-label={`${r.label}: ${r.userIds.length}`}
                        >
                          <span aria-hidden="true">{r.emoji}</span> {r.userIds.length}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="flex gap-2">
              <span className="text-lg shrink-0" aria-hidden="true">{currentUser.avatar}</span>
              <div className="flex-1 flex gap-2">
                <label className="sr-only" htmlFor={`comment-${task.id}`}>Add a comment</label>
                <input
                  id={`comment-${task.id}`}
                  type="text"
                  placeholder="Add a comment…"
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddComment()}
                  className="flex-1 bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2 text-sm outline-none border border-[var(--color-border-light)] dark:border-gray-700"
                />
                <button
                  onClick={handleAddComment}
                  disabled={!commentText.trim()}
                  className="bg-[var(--color-primary)] disabled:opacity-40 text-white px-3 py-2 rounded-xl text-sm font-semibold hover:opacity-90"
                  aria-label="Send comment"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
