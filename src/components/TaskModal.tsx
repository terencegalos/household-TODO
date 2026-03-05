'use client';

import { useState } from 'react';
import { Task, TaskCategory, TaskPriority, RecurringType } from '@/types';
import { useApp } from '@/contexts/AppContext';
import { shiftDate, toDateKey } from '@/lib/taskSchedule';

interface TaskModalProps {
  task: Task | null;
  onClose: () => void;
}

const emptyForm = (): Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'reactions' | 'commentCount'> => ({
  title: '',
  description: '',
  category: 'cleaning',
  status: 'pending',
  priority: 'medium',
  assigneeIds: [],
  dueDate: '',
  timeEstimate: undefined,
  recurring: 'none',
  recurringDay: undefined,
  notes: '',
  tags: [],
  createdBy: '',
  sortOrder: 0,
});

export default function TaskModal({ task, onClose }: TaskModalProps) {
  const { state, dispatch, currentUser } = useApp();
  const today = toDateKey(new Date());
  const [showAdvanced, setShowAdvanced] = useState(Boolean(task));
  const [form, setForm] = useState<ReturnType<typeof emptyForm>>(
    task
      ? { title: task.title, description: task.description, category: task.category, status: task.status, priority: task.priority, assigneeIds: task.assigneeIds, dueDate: task.dueDate, timeEstimate: task.timeEstimate, recurring: task.recurring, recurringDay: task.recurringDay, notes: task.notes, tags: task.tags, createdBy: task.createdBy, sortOrder: task.sortOrder ?? 0 }
      : { ...emptyForm(), createdBy: currentUser.id }
  );
  const [tagInput, setTagInput] = useState('');

  const set = (field: string, value: any) => setForm(f => ({ ...f, [field]: value }));

  const toggleAssignee = (uid: string) => {
    set('assigneeIds', form.assigneeIds.includes(uid)
      ? form.assigneeIds.filter(id => id !== uid)
      : [...form.assigneeIds, uid]
    );
  };

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !form.tags.includes(t)) {
      set('tags', [...form.tags, t]);
    }
    setTagInput('');
  };

  const removeTag = (t: string) => set('tags', form.tags.filter(x => x !== t));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const now = new Date().toISOString();
    if (task) {
      dispatch({ type: 'UPDATE_TASK', task: { ...task, ...form, updatedAt: now, ...(form.status === 'done' && !task.completedAt ? { completedAt: now } : {}) } });
      dispatch({ type: 'ADD_ACTIVITY', item: { id: crypto.randomUUID(), type: 'updated', taskId: task.id, taskTitle: form.title, userId: currentUser.id, detail: 'updated task', createdAt: now } });
    } else {
      const newTask: Task = { ...form, id: crypto.randomUUID(), createdAt: now, updatedAt: now, reactions: [], commentCount: 0, sortOrder: 0 };
      dispatch({ type: 'ADD_TASK', task: newTask });
      dispatch({ type: 'ADD_ACTIVITY', item: { id: crypto.randomUUID(), type: 'created', taskId: newTask.id, taskTitle: form.title, userId: currentUser.id, detail: 'created a new task', createdAt: now } });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm fade-in" onClick={onClose} aria-hidden="true" />

      <form
        onSubmit={handleSubmit}
        className="slide-up relative bg-[var(--color-surface)] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-[var(--shadow-xl)] max-h-[90vh] overflow-y-auto"
      >
        {/* Handle */}
        <div className="sticky top-0 z-10 bg-[var(--color-surface)] pt-3 pb-0 px-5">
          <div className="w-10 h-1 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto mb-4" aria-hidden="true" />
          <div className="flex items-center justify-between mb-4">
            <h2 id="task-modal-title" className="text-xl font-bold text-[var(--color-text)]">{task ? '✏️ Edit Task' : '➕ Add New Task'}</h2>
            <button type="button" onClick={onClose} className="touch-xs p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-[var(--color-text-muted)]" aria-label="Close dialog">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18L18 6M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
            </button>
          </div>
        </div>

        <div className="px-5 pb-6 space-y-4">
          {/* Title */}
          <div>
            <label htmlFor="task-title" className="text-sm font-bold text-[var(--color-text-secondary)] mb-1 block">Task Name <span className="text-[var(--color-danger)]" aria-hidden="true">*</span><span className="sr-only">(required)</span></label>
            <input
              id="task-title"
              type="text"
              required
              aria-required="true"
              value={form.title}
              onChange={e => set('title', e.target.value)}
              placeholder="e.g. Vacuum the living room"
              className="w-full bg-[var(--color-surface-raised)] border-2 border-[var(--color-border)] rounded-xl px-4 py-3 text-base text-[var(--color-text)] placeholder-[var(--color-text-muted)] outline-none font-medium"
              autoFocus
            />
            <p className="text-xs text-[var(--color-text-muted)] mt-1" id="task-title-hint">Describe what needs to be done in a few words</p>
          </div>

          {/* Due date */}
          <div>
            <label htmlFor="task-due" className="text-sm font-bold text-[var(--color-text-secondary)] mb-1 block">Due Date</label>
            <input
              id="task-due"
              type="date"
              value={form.dueDate}
              onChange={e => set('dueDate', e.target.value)}
              className="w-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl px-3 py-2.5 text-sm text-[var(--color-text)] outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => set('dueDate', today)}
                className="px-2.5 py-1 text-xs rounded-lg bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] hover:bg-[var(--color-primary-lighter)]"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => set('dueDate', shiftDate(today, 1))}
                className="px-2.5 py-1 text-xs rounded-lg bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] hover:bg-[var(--color-primary-lighter)]"
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => set('dueDate', shiftDate(today, 7))}
                className="px-2.5 py-1 text-xs rounded-lg bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] hover:bg-[var(--color-primary-lighter)]"
              >
                +7 days
              </button>
              <button
                type="button"
                onClick={() => set('dueDate', '')}
                className="px-2.5 py-1 text-xs rounded-lg bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] hover:bg-red-50 dark:hover:bg-red-950"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Recurring */}
          <div>
            <label className="text-sm font-bold text-[var(--color-text-secondary)] mb-0.5 block">Repeat this task?</label>
            <p className="text-xs text-[var(--color-text-muted)] mb-2">The task will be added again automatically</p>
            <div className="flex gap-2">
              {(['none', 'daily', 'weekly', 'monthly'] as RecurringType[]).map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => set('recurring', r)}
                  className={`flex-1 text-xs py-2 rounded-xl font-semibold transition-all ${
                    form.recurring === r ? 'bg-indigo-500 text-white' : 'bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] hover:bg-[var(--color-primary-lighter)]'
                  }`}
                >
                  {r === 'none' ? '—' : r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
            {form.recurring === 'weekly' && (
              <div className="mt-3">
                <label className="text-sm font-bold text-[var(--color-text-secondary)] mb-1 block">Repeat on which day?</label>
                <select
                  value={form.recurringDay ?? ''}
                  onChange={e => set('recurringDay', e.target.value ? parseInt(e.target.value) : undefined)}
                  className="w-full p-3 border border-[var(--color-border)] rounded-xl bg-[var(--color-surface-raised)] text-[var(--color-text)] focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Select a day</option>
                  <option value={1}>Monday</option>
                  <option value={2}>Tuesday</option>
                  <option value={3}>Wednesday</option>
                  <option value={4}>Thursday</option>
                  <option value={5}>Friday</option>
                  <option value={6}>Saturday</option>
                  <option value={0}>Sunday</option>
                </select>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--color-border)] p-3 bg-[var(--color-surface-raised)]/70">
            <button
              type="button"
              onClick={() => setShowAdvanced(v => !v)}
              className="w-full flex items-center justify-between text-sm font-semibold text-[var(--color-text-secondary)]"
              aria-expanded={showAdvanced}
            >
              <span>More options</span>
              <span>{showAdvanced ? '▴' : '▾'}</span>
            </button>
            {!showAdvanced && (
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Category, priority, assignees, tags, notes, and time estimate</p>
            )}
          </div>

          {showAdvanced && (
            <>
              {/* Description */}
              <div>
                <label className="text-sm font-bold text-[var(--color-text-secondary)] mb-1 block">Details <span className="text-[var(--color-text-muted)] font-normal">(optional)</span></label>
                <textarea
                  value={form.description}
                  onChange={e => set('description', e.target.value)}
                  rows={3}
                  placeholder="Add any extra instructions or details here…"
                  className="w-full bg-[var(--color-surface-raised)] border-2 border-[var(--color-border)] rounded-xl px-4 py-3 text-base text-[var(--color-text)] placeholder-[var(--color-text-muted)] outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
                />
              </div>

              {/* Category & Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-bold text-[var(--color-text-secondary)] mb-1 block">Room / Type</label>
                  <select
                    value={form.category}
                    onChange={e => set('category', e.target.value as TaskCategory)}
                    className="w-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl px-3 py-2.5 text-sm text-[var(--color-text)] outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    <option value="cleaning">🧹 Cleaning</option>
                    <option value="laundry">👕 Laundry</option>
                    <option value="cooking">🍳 Cooking</option>
                    <option value="maintenance">🔧 Maintenance</option>
                    <option value="shopping">🛒 Shopping</option>
                    <option value="other">📌 Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-bold text-[var(--color-text-secondary)] mb-1 block">How urgent?</label>
                  <select
                    value={form.priority}
                    onChange={e => set('priority', e.target.value as TaskPriority)}
                    className="w-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl px-3 py-2.5 text-sm text-[var(--color-text)] outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    <option value="urgent">🔴 Urgent</option>
                    <option value="high">🟠 High</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="low">⚪ Low</option>
                  </select>
                </div>
              </div>

              {/* Time estimate */}
              <div>
                <label className="text-sm font-bold text-[var(--color-text-secondary)] mb-1 block">Time needed (min)</label>
                <input
                  type="number"
                  min={1}
                  value={form.timeEstimate ?? ''}
                  onChange={e => set('timeEstimate', e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="e.g. 60"
                  className="w-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl px-3 py-2.5 text-sm text-[var(--color-text)] placeholder-[var(--color-text-muted)] outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>

              {/* Assign users */}
              <div>
                <div className="flex items-center justify-between mb-0.5">
                  <label className="text-sm font-bold text-[var(--color-text-secondary)] block">Who should do this?</label>
                  <button
                    type="button"
                    onClick={() => set('assigneeIds', [])}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-200"
                  >
                    Clear all
                  </button>
                </div>
                <p className="text-xs text-[var(--color-text-muted)] mb-2">Tap a person to assign them to this task</p>
                <div className="flex flex-wrap gap-2">
                  {state.users.map(user => {
                    const selected = form.assigneeIds.includes(user.id);
                    return (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => toggleAssignee(user.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${
                          selected ? 'bg-indigo-500 text-white shadow-md' : 'bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] hover:bg-[var(--color-primary-lighter)]'
                        }`}
                      >
                        <span>{user.avatar}</span> {user.name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-[var(--color-text-muted)] mt-2">Tip: use this section to quickly reassign tasks to a different person.</p>
              </div>

              {/* Tags */}
              <div>
                <label className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wide mb-1 block">Tags</label>
                <div className="flex gap-2 mb-2 flex-wrap">
                  {form.tags.map(tag => (
                    <span key={tag} className="flex items-center gap-1 text-xs bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 px-2 py-1 rounded-full font-medium">
                      #{tag}
                      <button type="button" onClick={() => removeTag(tag)} className="text-indigo-400 hover:text-indigo-700 ml-0.5">×</button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
                    placeholder="Add tag and press Enter"
                    className="flex-1 bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text)] placeholder-[var(--color-text-muted)] outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <button type="button" onClick={addTag} className="bg-[var(--color-border-light)] text-[var(--color-text-secondary)] px-3 py-2 rounded-xl text-sm hover:bg-indigo-100 dark:hover:bg-indigo-900">+</button>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wide mb-1 block">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={e => set('notes', e.target.value)}
                  rows={2}
                  placeholder="Any extra notes…"
                  className="w-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-sm text-[var(--color-text)] placeholder-[var(--color-text-muted)] outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
                />
              </div>
            </>
          )}

          {/* Submit */}
          <div className="space-y-2 pt-2">
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] text-white py-4 rounded-2xl font-bold text-lg hover:opacity-90 active:scale-[0.98] transition-all shadow-[var(--shadow-lg)]"
            >
              {task ? '💾 Save Changes' : '✨ Save Task'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full text-[var(--color-text-muted)] py-3 rounded-2xl font-semibold text-base hover:bg-[var(--color-surface-raised)] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
