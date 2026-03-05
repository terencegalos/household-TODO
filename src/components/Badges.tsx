'use client';

import {
  TaskStatus, TaskPriority, TaskCategory,
} from '@/types';

// ── Priority ──────────────────────────────────────────────────────────────
const PRIORITY_CONFIG: Record<TaskPriority, { label: string; classes: string; dot: string }> = {
  low:    { label: 'Low',    classes: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',      dot: 'bg-slate-400' },
  medium: { label: 'Medium', classes: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',      dot: 'bg-amber-400' },
  high:   { label: 'High',   classes: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',      dot: 'bg-orange-500' },
  urgent: { label: 'Urgent', classes: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 urgent-pulse', dot: 'bg-red-500' },
};

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const cfg = PRIORITY_CONFIG[priority];
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md ${cfg.classes}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ── Status ────────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<TaskStatus, { label: string; classes: string }> = {
  pending:       { label: 'Pending',     classes: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400' },
  'in-progress': { label: 'In Progress', classes: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300' },
  done:          { label: 'Done',        classes: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400' },
  overdue:       { label: 'Overdue',     classes: 'bg-slate-100 text-red-500 dark:bg-slate-800 dark:text-red-400 urgent-pulse' },
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
}

// ── Category ──────────────────────────────────────────────────────────────
const CATEGORY_CONFIG: Record<TaskCategory, { label: string; icon: string; classes: string }> = {
  cleaning:    { label: 'Cleaning',    icon: '🧹', classes: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  laundry:     { label: 'Laundry',     icon: '👕', classes: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  cooking:     { label: 'Cooking',     icon: '🍳', classes: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  maintenance: { label: 'Maintenance', icon: '🔧', classes: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  shopping:    { label: 'Shopping',    icon: '🛒', classes: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  other:       { label: 'Other',       icon: '📌', classes: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
};

export function CategoryBadge({ category }: { category: TaskCategory }) {
  const cfg = CATEGORY_CONFIG[category];
  return (
    <span className={`inline-flex items-center text-[10px] font-medium px-2 py-0.5 rounded-md ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
}

export { CATEGORY_CONFIG, STATUS_CONFIG, PRIORITY_CONFIG };
