'use client';

import { useApp } from '@/contexts/AppContext';
import { CATEGORY_CONFIG } from './Badges';
import { TaskCategory } from '@/types';
import DaySlider from './DaySlider';
import { getTaskStatusForDate, isTaskScheduledForDate, toDateKey } from '@/lib/taskSchedule';

export default function Dashboard() {
  const { state, stats, dispatch } = useApp();
  const selectedDateLabel = new Date(`${state.selectedDate}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  const isToday = state.selectedDate === toDateKey(new Date());

  const progressPercent = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
  const dayTasks = state.tasks.filter(task => isTaskScheduledForDate(task, state.selectedDate));
  const activeDayTasks = dayTasks.filter(task => getTaskStatusForDate(task, state.selectedDate) !== 'done');

  const categoryCounts = (Object.keys(CATEGORY_CONFIG) as TaskCategory[]).map(cat => ({
    ...CATEGORY_CONFIG[cat],
    category: cat,
    count: dayTasks.filter(t => t.category === cat).length,
  })).filter(c => c.count > 0);

  const firstName = state.users.find(u => u.id === state.currentUserId)?.name.split(' ')[0] ?? 'there';

  return (
    <div className="space-y-5 fade-in" id="main-content">
      {/* Greeting hero */}
      <section className="bg-gradient-to-br from-[var(--color-primary)] to-indigo-500 rounded-3xl p-5 text-white shadow-[var(--shadow-lg)]" aria-label="Daily summary">
        <p className="text-base opacity-90 font-medium">Good {getTimeGreeting()}, {firstName}! 👋</p>
        <h2 className="text-3xl font-bold mt-1">Welcome back!</h2>
        <p className="text-sm opacity-80 mt-1">{isToday ? 'Today' : selectedDateLabel} · {stats.total} tasks · {stats.pending} still to do</p>

        {/* Progress bar */}
        <div className="mt-4" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label={`Day progress: ${progressPercent}% complete`}>
          <div className="flex justify-between text-sm mb-1.5 opacity-90 font-medium">
            <span>Day progress</span>
            <span>{progressPercent}% done {progressPercent === 100 ? '🎉' : ''}</span>
          </div>
          <div className="h-3 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all"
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
        <section className="bg-[var(--color-warning-light)] dark:bg-amber-950/40 border-2 border-amber-200 dark:border-amber-800 rounded-3xl p-4" aria-label="Getting started">
          <h3 className="font-bold text-amber-800 dark:text-amber-300 text-base mb-2">👋 Getting started is easy!</h3>
          <ol className="space-y-2 text-sm text-amber-700 dark:text-amber-400">
            <li className="flex items-start gap-2"><span className="font-bold" aria-hidden="true">1.</span> Tap <strong>✅ My Tasks</strong> at the bottom of the screen</li>
            <li className="flex items-start gap-2"><span className="font-bold" aria-hidden="true">2.</span> Press the big <strong>+ Add Task</strong> button</li>
            <li className="flex items-start gap-2"><span className="font-bold" aria-hidden="true">3.</span> Fill in the task name and tap <strong>Save Task</strong></li>
          </ol>
        </section>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Task statistics">
        {[
          { label: 'Done',       value: stats.done,       icon: '✅', bg: 'bg-emerald-500', filter: 'done' },
          { label: 'In Progress', value: stats.inProgress, icon: '🔄', bg: 'bg-blue-500',    filter: 'in-progress' },
          { label: 'To Do',      value: stats.pending,    icon: '⏳', bg: 'bg-amber-500',   filter: 'pending' },
          { label: 'Overdue',    value: stats.overdue,    icon: '🚨', bg: 'bg-rose-500',    filter: 'overdue' },
        ].map(item => (
          <button
            key={item.label}
            onClick={() => {
              dispatch({ type: 'SET_FILTER_STATUS', status: item.filter as 'done' | 'in-progress' | 'pending' | 'overdue' });
              dispatch({ type: 'SET_VIEW', view: 'tasks' });
            }}
            className={`card-hover ${item.bg} rounded-2xl p-4 text-white shadow-[var(--shadow-md)] text-left active:scale-[0.97] transition-transform`}
            aria-label={`View ${item.label}: ${item.value} tasks`}
          >
            <span className="text-2xl" aria-hidden="true">{item.icon}</span>
            <div className="text-3xl font-bold mt-1 leading-none">{item.value}</div>
            <div className="text-xs mt-1 opacity-90 font-semibold uppercase tracking-wide">{item.label}</div>
          </button>
        ))}
      </div>

      {/* Selected day tasks */}
      {activeDayTasks.length > 0 && (
        <section className="bg-[var(--color-surface)] text-[var(--color-text)] rounded-3xl p-4 shadow-[var(--shadow-sm)] border border-[var(--color-border-light)] dark:border-gray-800" aria-label="Today's tasks">
          <h3 className="font-bold text-lg mb-3 flex items-center gap-2 text-[var(--color-text)]">
            <span aria-hidden="true">📌</span> {isToday ? 'Due Today' : `Due ${selectedDateLabel}`}
            <span className="ml-auto bg-red-100 text-[var(--color-danger)] dark:bg-red-900/40 dark:text-red-300 text-sm px-2.5 py-0.5 rounded-full font-semibold">
              {activeDayTasks.length} task{activeDayTasks.length !== 1 ? 's' : ''}
            </span>
          </h3>
          <div className="space-y-2">
            {activeDayTasks.map(task => (
              <button
                key={task.id}
                onClick={() => dispatch({ type: 'SET_VIEW', view: 'tasks' })}
                className="w-full flex items-center gap-3 p-3 rounded-2xl bg-gray-50 dark:bg-gray-800 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-[var(--color-text)] text-left transition-colors active:scale-[0.98]"
                aria-label={`View task: ${task.title}`}
              >
                <span className="text-2xl" aria-hidden="true">{CATEGORY_CONFIG[task.category].icon}</span>
                <span className="text-base font-medium text-[var(--color-text)] flex-1 truncate">{task.title}</span>
                <svg className="w-4 h-4 text-[var(--color-primary)] shrink-0" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Category breakdown */}
      {categoryCounts.length > 0 && (
        <section className="bg-[var(--color-surface)] rounded-3xl p-4 shadow-[var(--shadow-sm)] border border-[var(--color-border-light)] dark:border-gray-800" aria-label="Tasks by category">
          <h3 className="font-bold text-lg mb-3 text-[var(--color-text)]">📂 Tasks by Room / Type</h3>
          <div className="space-y-3">
            {categoryCounts.map(cat => (
              <div key={cat.category} className="flex items-center gap-3">
                <span className="text-xl w-7" aria-hidden="true">{cat.icon}</span>
                <span className="text-sm flex-1 text-[var(--color-text-secondary)] font-medium">{cat.label}</span>
                <div className="flex-1 h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden" role="progressbar" aria-valuenow={cat.count} aria-valuemax={stats.total} aria-label={`${cat.label}: ${cat.count} of ${stats.total} tasks`}>
                  <div
                    className="h-full bg-[var(--color-primary-light)] rounded-full transition-all"
                    style={{ width: `${(cat.count / Math.max(stats.total, 1)) * 100}%`, transitionDuration: 'var(--duration-slow)' }}
                  />
                </div>
                <span className="text-sm font-bold text-[var(--color-text-muted)] w-5 text-right">{cat.count}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent activity */}
      <section className="bg-[var(--color-surface)] rounded-3xl p-4 shadow-[var(--shadow-sm)] border border-[var(--color-border-light)] dark:border-gray-800" aria-label="Recent activity">
        <h3 className="font-bold text-lg mb-3 flex items-center gap-2 text-[var(--color-text)]">
          <span aria-hidden="true">⚡</span> Recent Activity
          <button
            onClick={() => dispatch({ type: 'SET_VIEW', view: 'activity' })}
            className="ml-auto text-sm text-[var(--color-primary)] font-semibold flex items-center gap-1"
          >
            See all
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </h3>
        <div className="space-y-3">
          {state.activity.slice(0, 4).map(item => {
            const user = state.users.find(u => u.id === item.userId);
            return (
              <div key={item.id} className="flex items-start gap-3">
                <span className="text-2xl" aria-hidden="true">{user?.avatar ?? '👤'}</span>
                <div>
                  <span className="text-sm font-semibold">{user?.name.split(' ')[0] ?? 'Someone'}</span>
                  <span className="text-sm text-[var(--color-text-muted)]"> {item.detail}</span>
                  {item.taskTitle && (
                    <span className="text-sm font-medium text-[var(--color-primary)]"> &ldquo;{item.taskTitle}&rdquo;</span>
                  )}
                  <div className="text-xs text-[var(--color-text-muted)] mt-0.5">{timeAgo(item.createdAt)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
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
