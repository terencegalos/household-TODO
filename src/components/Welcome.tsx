'use client';

import { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';

const STEPS = [
  {
    icon: '🏠',
    title: 'Welcome to HouseKeeper!',
    body: 'This app helps you and your family keep track of household tasks, write notes, and stay organised — all in one place.',
  },
  {
    icon: '✅',
    title: 'Add and manage tasks',
    body: 'Tap "My Tasks" at the bottom, then press the big green "+ Add Task" button. Fill in the task name and tap "Save Task". Done!',
  },
  {
    icon: '📅',
    title: 'See your schedule',
    body: 'Tap "Calendar" to see which tasks are due on each day. Tasks with a due date will appear as coloured dots on the calendar.',
  },
  {
    icon: '📝',
    title: 'Write notes',
    body: 'Tap "Notes" to jot down reminders or instructions for you or your housekeeper. Notes are saved automatically.',
  },
  {
    icon: '👤',
    title: 'Switch between people',
    body: 'Tap your name in the top-right corner to switch between family members and the housekeeper. Each person can see their own tasks.',
  },
];

const STORAGE_KEY = 'hk-welcome-dismissed';

export default function Welcome() {
  const { dispatch } = useApp();
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && !localStorage.getItem(STORAGE_KEY)) {
      setVisible(true);
    }
  }, []);

  const dismiss = () => {
    localStorage.setItem(STORAGE_KEY, '1');
    setVisible(false);
  };

  const goToTasks = () => {
    dismiss();
    dispatch({ type: 'SET_VIEW', view: 'tasks' });
  };

  if (!visible) return null;

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={dismiss} />

      <div className="relative bg-white dark:bg-gray-900 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 fade-in">
        {/* Progress dots */}
        <div className="flex justify-center gap-2 mb-6">
          {STEPS.map((_, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              aria-label={`Go to step ${i + 1}`}
              className={`h-2 rounded-full transition-all ${
                i === step ? 'w-6 bg-indigo-500' : 'w-2 bg-gray-200 dark:bg-gray-700'
              }`}
            />
          ))}
        </div>

        {/* Icon */}
        <div className="text-6xl text-center mb-4">{current.icon}</div>

        {/* Content */}
        <h2 className="text-2xl font-bold text-center mb-3">{current.title}</h2>
        <p className="text-base text-gray-600 dark:text-gray-400 text-center leading-relaxed mb-8">{current.body}</p>

        {/* Actions */}
        <div className="space-y-3">
          {isLast ? (
            <button
              onClick={goToTasks}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white py-4 rounded-2xl font-bold text-lg hover:from-indigo-600 hover:to-purple-700 active:scale-95 transition-all shadow-lg"
            >
              ✅ Let&apos;s Get Started!
            </button>
          ) : (
            <button
              onClick={() => setStep(s => s + 1)}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white py-4 rounded-2xl font-bold text-lg hover:from-indigo-600 hover:to-purple-700 active:scale-95 transition-all shadow-lg"
            >
              Next →
            </button>
          )}
          <button
            onClick={dismiss}
            className="w-full text-gray-400 dark:text-gray-500 py-3 text-sm font-medium hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            Skip intro
          </button>
        </div>
      </div>
    </div>
  );
}
