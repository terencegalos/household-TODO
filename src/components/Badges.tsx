'use client';

import {
  TaskStatus, TaskPriority, TaskCategory,
} from '@/types';

// ── Priority ──────────────────────────────────────────────────────────────
const PRIORITY_CONFIG: Record<TaskPriority, { label: string; classes: string; dot: string }> = {
  low:    { label: 'Low',    classes: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',      dot: 'bg-slate-400' },
  medium: { label: 'Medium', classes: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300', dot: 'bg-yellow-400' },
  high:   { label: 'High',   classes: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300', dot: 'bg-orange-500' },
  urgent: { label: 'Urgent', classes: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 urgent-pulse', dot: 'bg-red-500' },
};

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const cfg = PRIORITY_CONFIG[priority];
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${cfg.classes}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ── Status ────────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<TaskStatus, { label: string; classes: string; icon: string }> = {
  pending:     { label: 'Pending',     classes: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',        icon: '⏳' },
  'in-progress': { label: 'In Progress', classes: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',       icon: '🔄' },
  done:        { label: 'Done',        classes: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300', icon: '✅' },
  overdue:     { label: 'Overdue',     classes: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 urgent-pulse', icon: '🚨' },
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${cfg.classes}`}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

// ── Category ──────────────────────────────────────────────────────────────
const CATEGORY_CONFIG: Record<TaskCategory, { label: string; icon: string; classes: string }> = {
  cleaning:    { label: 'Cleaning',    icon: '🧹', classes: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300' },
  laundry:     { label: 'Laundry',     icon: '👕', classes: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300' },
  cooking:     { label: 'Cooking',     icon: '🍳', classes: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  maintenance: { label: 'Maintenance', icon: '🔧', classes: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' },
  shopping:    { label: 'Shopping',    icon: '🛒', classes: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300' },
  other:       { label: 'Other',       icon: '📌', classes: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' },
};

export function CategoryBadge({ category }: { category: TaskCategory }) {
  const cfg = CATEGORY_CONFIG[category];
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${cfg.classes}`}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

export { CATEGORY_CONFIG, STATUS_CONFIG, PRIORITY_CONFIG };
