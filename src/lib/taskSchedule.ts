import type { Task } from '@/types';

export function toDateKey(value: Date | string): string {
  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toISOString().split('T')[0];
  }
  return value.toISOString().split('T')[0];
}

export function shiftDate(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

function getAnchorDate(task: Task): Date | null {
  const base = task.dueDate || task.createdAt;
  if (!base) return null;
  const parsed = new Date(base.length === 10 ? `${base}T00:00:00` : base);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

export function isTaskScheduledForDate(task: Task, dateKey: string): boolean {
  if (task.recurring === 'none') return task.dueDate === dateKey;

  const anchor = getAnchorDate(task);
  if (!anchor) return false;

  const selected = new Date(`${dateKey}T00:00:00`);
  if (selected.getTime() < new Date(anchor.toISOString().split('T')[0] + 'T00:00:00').getTime()) {
    return false;
  }

  if (task.recurring === 'daily') return true;
  if (task.recurring === 'weekly') {
    const targetDay = task.recurringDay ?? anchor.getDay();
    return selected.getDay() === targetDay;
  }
  if (task.recurring === 'monthly') return selected.getDate() === anchor.getDate();
  return false;
}

export function isTaskDoneForDate(task: Task, dateKey: string): boolean {
  if (task.recurring === 'none') return task.status === 'done';
  if (!task.completedAt) return false;
  return toDateKey(task.completedAt) === dateKey;
}

export function getTaskStatusForDate(task: Task, dateKey: string): Task['status'] | 'overdue' {
  if (isTaskDoneForDate(task, dateKey)) return 'done';

  if (task.recurring !== 'none') {
    return task.status === 'in-progress' ? 'in-progress' : 'pending';
  }

  if (task.status !== 'done' && task.dueDate && task.dueDate < dateKey) return 'overdue';
  return task.status;
}