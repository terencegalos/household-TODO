'use client';

import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { CATEGORY_CONFIG, StatusBadge } from './Badges';
import { getTaskStatusForDate, isTaskScheduledForDate, toDateKey } from '@/lib/taskSchedule';

function getMonthDays(year: number, month: number) {
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  return { first, days };
}

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAY_NAMES = ['Su','Mo','Tu','We','Th','Fr','Sa'];

export default function ScheduleView() {
  const { state, dispatch } = useApp();
  const today = new Date();
  const selectedDate = state.selectedDate;
  const selectedDateObj = new Date(`${selectedDate}T00:00:00`);
  const [curr, setCurr] = useState({ year: selectedDateObj.getFullYear(), month: selectedDateObj.getMonth() });

  const { first, days } = getMonthDays(curr.year, curr.month);
  const todayStr = toDateKey(today);

  // Map date strings to task counts (includes recurring tasks)
  const taskByDate: Record<string, number> = {};
  const overdueByDate: Record<string, number> = {};
  for (let day = 1; day <= days; day += 1) {
    const dateStr = `${curr.year}-${String(curr.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayTasks = state.tasks.filter(task => isTaskScheduledForDate(task, dateStr));
    const count = dayTasks.length;
    const overdueCount = dayTasks.filter(task => getTaskStatusForDate(task, dateStr) === 'overdue').length;
    if (count > 0) {
      taskByDate[dateStr] = count;
    }
    if (overdueCount > 0) {
      overdueByDate[dateStr] = overdueCount;
    }
  }

  const prevMonth = () => setCurr(c => c.month === 0 ? { year: c.year - 1, month: 11 } : { ...c, month: c.month - 1 });
  const nextMonth = () => setCurr(c => c.month === 11 ? { year: c.year + 1, month: 0 } : { ...c, month: c.month + 1 });

  const selectedTasks = state.tasks
    .filter(t => isTaskScheduledForDate(t, selectedDate))
    .sort((a, b) => {
      const p = { urgent: 0, high: 1, medium: 2, low: 3 };
      return p[a.priority] - p[b.priority];
    });

  return (
    <div className="space-y-4 fade-in">
      {/* Calendar card */}
      <div className="bg-[var(--color-surface)] rounded-3xl p-4 shadow-sm border border-[var(--color-border-light)] dark:border-gray-800">
        {/* Month nav */}
        <div className="flex items-center justify-between mb-4">
          <button onClick={prevMonth} className="p-2 rounded-xl hover:bg-[var(--color-surface-raised)] text-[var(--color-text-muted)]">‹</button>
          <h3 className="font-bold text-base">{MONTH_NAMES[curr.month]} {curr.year}</h3>
          <button onClick={nextMonth} className="p-2 rounded-xl hover:bg-[var(--color-surface-raised)] text-[var(--color-text-muted)]">›</button>
        </div>

        {/* Day labels */}
        <div className="grid grid-cols-7 mb-1">
          {DAY_NAMES.map(d => (
            <div key={d} className="text-center text-[10px] font-semibold text-[var(--color-text-muted)] py-1">{d}</div>
          ))}
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: first }).map((_, i) => (
            <div key={`e-${i}`} />
          ))}
          {Array.from({ length: days }).map((_, i) => {
            const day = i + 1;
            const dateStr = `${curr.year}-${String(curr.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;
            const count = taskByDate[dateStr] ?? 0;
            const overdueCount = overdueByDate[dateStr] ?? 0;
            const indicatorClass = overdueCount > 0
              ? (isSelected ? 'bg-white' : 'bg-rose-500')
              : (isSelected ? 'bg-white/70' : 'bg-indigo-400');
            const dayLabel = count > 0
              ? `${dateStr}: ${count} task${count === 1 ? '' : 's'}${overdueCount > 0 ? `, ${overdueCount} overdue` : ''}`
              : `${dateStr}: no tasks`;

            return (
              <button
                key={day}
                onClick={() => dispatch({ type: 'SET_SELECTED_DATE', date: dateStr })}
                aria-label={dayLabel}
                className={`relative aspect-square rounded-xl flex flex-col items-center justify-center text-sm font-medium transition-all ${
                  isSelected
                    ? 'bg-indigo-500 text-white shadow-md scale-105'
                    : isToday
                      ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-300 dark:ring-indigo-700'
                      : 'hover:bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)]'
                }`}
              >
                {day}
                {count > 0 && (
                  <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${indicatorClass}`} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected day tasks */}
      <div className="bg-[var(--color-surface)] rounded-3xl p-4 shadow-sm border border-[var(--color-border-light)] dark:border-gray-800">
        <h3 className="font-bold text-base mb-3 flex items-center gap-2">
          📅 {new Date(selectedDate + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          <span className="ml-auto text-xs bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] px-2 py-0.5 rounded-full">{selectedTasks.length} tasks</span>
        </h3>

        {selectedTasks.length === 0 ? (
          <div className="text-center py-8 text-[var(--color-text-muted)]">
            <div className="text-4xl mb-2">🎉</div>
            <p className="text-sm">No tasks scheduled for this day</p>
            <button
              onClick={() => dispatch({ type: 'SET_VIEW', view: 'tasks' })}
              className="mt-3 text-xs text-indigo-500 dark:text-indigo-400 font-medium"
            >
              + Add a task
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {selectedTasks.map(task => {
              const effectiveStatus = getTaskStatusForDate(task, selectedDate);
              return (
                <div
                  key={task.id}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--color-surface-raised)] hover:bg-[var(--color-primary-lighter)] transition-colors"
                >
                  <span className="text-xl">{CATEGORY_CONFIG[task.category].icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${effectiveStatus === 'done' ? 'line-through text-[var(--color-text-muted)]' : 'text-[var(--color-text)]'}`}>
                      {task.title}
                    </p>
                    {task.timeEstimate && (
                      <p className="text-xs text-[var(--color-text-muted)]">⏱ {task.timeEstimate}m</p>
                    )}
                    {task.recurring !== 'none' && (
                      <p className="text-xs text-indigo-500 dark:text-indigo-300">🔁 {task.recurring}</p>
                    )}
                  </div>
                  <StatusBadge status={effectiveStatus} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
