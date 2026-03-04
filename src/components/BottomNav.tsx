'use client';

import { useApp } from '@/contexts/AppContext';
import { AppView } from '@/types';

const NAV_ITEMS: { view: AppView; icon: string; label: string }[] = [
  { view: 'dashboard', icon: '🏠', label: 'Home' },
  { view: 'tasks',     icon: '✅', label: 'My Tasks' },
  { view: 'schedule',  icon: '📅', label: 'Calendar' },
  { view: 'notes',     icon: '📝', label: 'Notes' },
  { view: 'activity',  icon: '💬', label: 'Updates' },
];

export default function BottomNav() {
  const { state, dispatch } = useApp();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 glass bg-white/95 dark:bg-gray-900/95 border-t border-[var(--color-border)] flex justify-around items-center h-20 px-1 shadow-[var(--shadow-lg)]"
      role="navigation"
      aria-label="Main navigation"
    >
      {NAV_ITEMS.map(item => {
        const active = state.view === item.view;
        return (
          <button
            key={item.view}
            onClick={() => dispatch({ type: 'SET_VIEW', view: item.view })}
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 flex-1 py-2 rounded-2xl mx-0.5 relative transition-all ${
              active
                ? 'bg-[var(--color-primary-lighter)] text-[var(--color-primary)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            {/* Active indicator dot */}
            {active && (
              <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-5 h-1 rounded-full bg-[var(--color-primary)] fade-in" aria-hidden="true" />
            )}
            <span className="text-2xl leading-none" aria-hidden="true">{item.icon}</span>
            <span className={`text-xs font-semibold leading-none ${active ? 'text-[var(--color-primary)]' : ''}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
