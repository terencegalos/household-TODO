'use client';

import { useApp } from '@/contexts/AppContext';
import DaySlider from './DaySlider';
import { toDateKey } from '@/lib/taskSchedule';
import { ActivityItem } from '@/types';

export default function Dashboard() {
  const { state, stats, dispatch } = useApp();
  const selectedDateLabel = new Date(`${state.selectedDate}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  const isToday = state.selectedDate === toDateKey(new Date());

  const progressPercent = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;

  const firstName = state.users.find(u => u.id === state.currentUserId)?.name.split(' ')[0] ?? 'there';

  return (
    <div className="space-y-5 fade-in" id="main-content">
      {/* Greeting hero */}
      <section className="bg-gradient-to-br from-[var(--color-primary)] to-indigo-500 rounded-2xl p-5 text-white shadow-[var(--shadow-md)]" aria-label="Daily summary">
        <p className="text-sm opacity-75 font-medium tracking-wide">Good {getTimeGreeting()}, {firstName}</p>
        <h2 className="text-2xl font-bold mt-0.5 tracking-tight">Welcome back</h2>
        <p className="text-sm opacity-70 mt-1">{isToday ? 'Today' : selectedDateLabel} &middot; {stats.total} tasks &middot; {stats.pending} to do</p>

        {/* Progress bar */}
        <div className="mt-4" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label={`Day progress: ${progressPercent}% complete`}>
          <div className="flex justify-between text-xs mb-2 opacity-80 font-medium">
            <span>Progress</span>
            <span>{progressPercent}%</span>
          </div>
          <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white/80 rounded-full transition-all"
              style={{ width: `${progressPercent}%`, transitionDuration: 'var(--duration-slow)' }}
            />
          </div>
        </div>
      </section>

      <DaySlider
        date={state.selectedDate}
        onChange={date => dispatch({ type: 'SET_SELECTED_DATE', date })}
      />

      {/* Quick start tip — shown only when there are no tasks */}
      {state.tasks.length === 0 && (
        <section className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4" aria-label="Getting started">
          <h3 className="font-semibold text-[var(--color-text)] text-sm mb-2">Getting started is easy</h3>
          <ol className="space-y-2 text-sm text-[var(--color-text-secondary)]">
            <li className="flex items-start gap-2"><span className="font-bold text-[var(--color-text-muted)]" aria-hidden="true">1.</span> Tap <strong>My Tasks</strong> at the bottom</li>
            <li className="flex items-start gap-2"><span className="font-bold text-[var(--color-text-muted)]" aria-hidden="true">2.</span> Press <strong>+ Add Task</strong></li>
            <li className="flex items-start gap-2"><span className="font-bold text-[var(--color-text-muted)]" aria-hidden="true">3.</span> Fill in the task name and tap <strong>Save</strong></li>
          </ol>
        </section>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Task statistics">
        {[
          { label: 'Done',        value: stats.done,       num: 'text-emerald-600 dark:text-emerald-400', filter: 'done',        size: 'text-3xl' },
          { label: 'In Progress', value: stats.inProgress, num: 'text-indigo-600 dark:text-indigo-400',   filter: 'in-progress', size: 'text-3xl' },
          { label: 'To Do',       value: stats.pending,    num: 'text-amber-600 dark:text-amber-400',     filter: 'pending',     size: 'text-4xl font-extrabold' },
          { label: 'Overdue',     value: stats.overdue,    num: 'text-rose-600 dark:text-rose-400',       filter: 'overdue',     size: 'text-3xl' },
        ].map(item => (
          <button
            key={item.label}
            onClick={() => {
              dispatch({ type: 'SET_FILTER_STATUS', status: item.filter as 'done' | 'in-progress' | 'pending' | 'overdue' });
              dispatch({ type: 'SET_VIEW', view: 'tasks' });
            }}
            className="card-hover bg-[var(--color-surface)] border border-[var(--color-border-light)] dark:border-gray-800 rounded-2xl p-4 text-left active:scale-[0.97] transition-transform shadow-[var(--shadow-xs)]"
            aria-label={`View ${item.label}: ${item.value} tasks`}
          >
            <div className={`${item.size} leading-none ${item.num}`}>{item.value}</div>
            <div className="text-xs mt-1.5 text-[var(--color-text-muted)] font-semibold uppercase tracking-wide">{item.label}</div>
          </button>
        ))}
      </div>

      {/* Recent activity */}
      <section className="bg-[var(--color-surface)] rounded-2xl p-4 shadow-[var(--shadow-xs)] border border-[var(--color-border-light)] dark:border-gray-800" aria-label="Recent activity">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm text-[var(--color-text)] tracking-wide">Recent Activity</h3>
          <button
            onClick={() => dispatch({ type: 'SET_VIEW', view: 'activity' })}
            className="text-xs text-[var(--color-primary)] font-medium"
          >
            See all
          </button>
        </div>
        <div className="space-y-3">
          {deduplicateActivity(state.activity).slice(0, 4).map(item => {
            const user = state.users.find(u => u.id === item.userId);
            return (
              <div key={item.id} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-[var(--color-primary-lighter)] dark:bg-indigo-950 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-xs font-bold text-[var(--color-primary)]">{(user?.name ?? 'S')[0].toUpperCase()}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[var(--color-text)]">
                    <span className="font-semibold">{user?.name.split(' ')[0] ?? 'Someone'}</span>
                    <span className="text-[var(--color-text-secondary)]"> {item.detail}</span>
                    {item.taskTitle && (
                      <span className="font-medium text-[var(--color-text)]"> &ldquo;{item.taskTitle}&rdquo;</span>
                    )}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{timeAgo(item.createdAt)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function deduplicateActivity(activity: ActivityItem[]) {
  // Keep only the latest entry per (taskId + detail-verb) pair to avoid noisy duplicates
  const seen = new Set<string>();
  const result = [];
  for (const item of activity) {
    const verb = item.detail.split(' ')[0];
    const key = `${item.taskId ?? ''}:${verb}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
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
