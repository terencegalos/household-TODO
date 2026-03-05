'use client';

import { shiftDate, toDateKey } from '@/lib/taskSchedule';

interface DaySliderProps {
  date: string;
  onChange: (nextDate: string) => void;
}

export default function DaySlider({ date, onChange }: DaySliderProps) {
  const todayKey = toDateKey(new Date());
  const isToday = date === todayKey;

  const label = new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="bg-[var(--color-surface)] rounded-2xl p-2 shadow-sm border border-[var(--color-border-light)] dark:border-gray-800">
      <div className="flex items-center gap-2">
        <button
          onClick={() => onChange(shiftDate(date, -1))}
          className="touch-xs px-3 rounded-xl bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)]"
          aria-label="View previous day"
        >
          ‹
        </button>
        <div className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold text-center ${
          isToday
            ? 'bg-indigo-500 text-white'
            : 'bg-[var(--color-surface-raised)] text-[var(--color-text)]'
        }`}>
          {isToday ? `Today · ${label}` : label}
        </div>
        <button
          onClick={() => onChange(shiftDate(date, 1))}
          className="touch-xs px-3 rounded-xl bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)]"
          aria-label="View next day"
        >
          ›
        </button>
      </div>
      {!isToday && (
        <button
          onClick={() => onChange(todayKey)}
          className="w-full mt-1.5 text-xs font-semibold text-indigo-500 dark:text-indigo-400 text-center py-1.5 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-950"
          aria-label="Return to today"
        >
          ↩ Return to Today
        </button>
      )}
    </div>
  );
}