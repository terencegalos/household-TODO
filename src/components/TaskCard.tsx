'use client';

import { useState } from 'react';
import { Task } from '@/types';
import { useApp } from '@/contexts/AppContext';
import { PriorityBadge, CategoryBadge } from './Badges';
import { getTaskStatusForDate, shiftDate } from '@/lib/taskSchedule';

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
}

export default function TaskCard({ task, onEdit }: TaskCardProps) {
  const { state, dispatch, currentUser, getUserById, getTaskComments } = useApp();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const comments = getTaskComments(task.id);
  const effectiveStatus = getTaskStatusForDate(task, state.selectedDate);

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
      <div className={`h-0.5 w-full ${
        task.priority === 'urgent' ? 'bg-red-500' :
        task.priority === 'high'   ? 'bg-orange-400' :
        task.priority === 'medium' ? 'bg-amber-300' :
        'bg-[var(--color-border-light)] dark:bg-gray-800'
      }`} aria-hidden="true" />

      <div className="p-4 space-y-3">
        {/* ── Title row ─────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className={`font-semibold text-base leading-snug ${effectiveStatus === 'done' ? 'line-through text-[var(--color-text-muted)]' : 'text-[var(--color-text)]'}`}>
              {task.title}
            </h3>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {/* Assignee avatars */}
            {task.assigneeIds.map(uid => {
              const u = getUserById(uid);
              return u ? (
                <span key={uid} title={u.name} aria-label={u.name} className="w-5 h-5 rounded-full bg-[var(--color-primary-lighter)] dark:bg-indigo-950 flex items-center justify-center text-[9px] font-bold text-[var(--color-primary)]">
                  {u.name[0].toUpperCase()}
                </span>
              ) : null;
            })}
            {canEdit && (
              <div className="flex gap-0.5" role="group" aria-label="Task actions">
                <button onClick={() => onEdit(task)} className="touch-xs p-2 rounded-lg hover:bg-[var(--color-primary-lighter)] dark:hover:bg-indigo-950 text-[var(--color-text-muted)] hover:text-[var(--color-primary)]" title="Edit" aria-label={`Edit task: ${task.title}`}>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </button>
                <button onClick={handleDelete} className="touch-xs p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950 text-[var(--color-text-muted)] hover:text-[var(--color-danger)]" title="Delete" aria-label={`Delete task: ${task.title}`}>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── Badges row ────────────────────────────────────────────── */}
        <div className="flex flex-wrap gap-1.5">
          <CategoryBadge category={task.category} />
          <PriorityBadge priority={task.priority} />
        </div>

        {/* ── Quick reschedule ──────────────────────────────────────── */}
        {canEdit && (
          <div className="flex flex-wrap gap-1.5">
            <button onClick={handleQuickReschedule} className="touch-xs px-2.5 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-indigo-50 dark:hover:bg-indigo-950 flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
              Postpone
            </button>
          </div>
        )}



        {/* ── Status toggle buttons ──────────────────────────────── */}
        {canEdit && (
          <div className="flex gap-1" role="radiogroup" aria-label="Task status">
            {(['pending', 'in-progress', 'done'] as Task['status'][]).map(s => (
              <button
                key={s}
                onClick={() => handleStatusChange(s)}
                role="radio"
                aria-checked={effectiveStatus === s}
                aria-label={`Mark as ${s}`}
                className={`flex-1 text-[11px] font-semibold py-1.5 rounded-lg transition-all ${
                  effectiveStatus === s
                    ? 'bg-[var(--color-primary)] text-white shadow-sm'
                    : 'bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] hover:bg-[var(--color-primary-lighter)] dark:hover:bg-indigo-950'
                }`}
              >
                {s === 'pending' ? 'Pending' : s === 'in-progress' ? 'In Progress' : 'Done'}
              </button>
            ))}
          </div>
        )}

        {/* ── Comments toggle ────────────────────────────────────── */}
        <div className="flex items-center pt-2 border-t border-[var(--color-border-light)] dark:border-gray-800">
          <button
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-primary)] font-medium transition-colors"
            aria-label={`${showComments ? 'Hide' : 'Show'} comments (${task.commentCount})`}
            aria-expanded={showComments}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            {task.commentCount > 0 ? `${task.commentCount} comment${task.commentCount !== 1 ? 's' : ''}` : 'Comment'}
          </button>
        </div>

        {showComments && (
          <div className="mt-1 pt-3 border-t border-[var(--color-border-light)] dark:border-gray-800 space-y-3 fade-in" role="region" aria-label={`Comments for ${task.title}`}>
            {comments.map(c => {
              const author = getUserById(c.userId);
              return (
                <div key={c.id} className="flex gap-2">
                  <span className="w-6 h-6 rounded-full bg-[var(--color-primary-lighter)] dark:bg-indigo-950 flex items-center justify-center text-[10px] font-bold text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden="true">
                    {(author?.name ?? 'S')[0].toUpperCase()}
                  </span>
                  <div className="flex-1 bg-[var(--color-surface-raised)] dark:bg-gray-800 rounded-xl px-3 py-2">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-[var(--color-text)]">{author?.name.split(' ')[0]}</span>
                      <span className="text-xs text-[var(--color-text-muted)]">{timeAgo(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-[var(--color-text-secondary)]">{c.text}</p>
                  </div>
                </div>
              );
            })}

            <div className="flex gap-2">
              <span className="w-6 h-6 rounded-full bg-[var(--color-primary-lighter)] dark:bg-indigo-950 flex items-center justify-center text-[10px] font-bold text-[var(--color-primary)] shrink-0" aria-hidden="true">
                {currentUser.name[0].toUpperCase()}
              </span>
              <div className="flex-1 flex gap-2">
                <label className="sr-only" htmlFor={`comment-${task.id}`}>Add a comment</label>
                <input
                  id={`comment-${task.id}`}
                  type="text"
                  placeholder="Add a comment…"
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddComment()}
                  className="flex-1 bg-[var(--color-surface-raised)] dark:bg-gray-800 rounded-xl px-3 py-2 text-sm outline-none border border-[var(--color-border-light)] dark:border-gray-700"
                />
                <button
                  onClick={handleAddComment}
                  disabled={!commentText.trim()}
                  className="bg-[var(--color-primary)] disabled:opacity-40 text-white px-3 py-2 rounded-xl text-sm font-medium hover:opacity-90"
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
