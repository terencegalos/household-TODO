'use client';

import { useApp } from '@/contexts/AppContext';
import { AppView } from '@/types';

const NAV_ITEMS: { view: AppView; label: string }[] = [
  { view: 'dashboard', label: 'Home'     },
  { view: 'tasks',     label: 'Tasks'    },
  { view: 'schedule',  label: 'Calendar' },
  { view: 'notes',     label: 'Notes'    },
  { view: 'activity',  label: 'Updates'  },
];

export default function BottomNav() {
  const { state, dispatch, unreadActivityCount } = useApp();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 bg-[var(--color-surface)] dark:bg-gray-900 border-t border-[var(--color-border)] flex justify-around items-center h-16 px-1"
      role="navigation"
      aria-label="Main navigation"
    >
      {NAV_ITEMS.map(item => {
        const active = state.view === item.view;
        const showBadge = item.view === 'activity' && unreadActivityCount > 0;
        return (
          <button
            key={item.view}
            onClick={() => dispatch({ type: 'SET_VIEW', view: item.view })}
            aria-label={item.label + (showBadge ? ` (${unreadActivityCount} unread)` : '')}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-col items-center justify-center flex-1 py-2 gap-0.5 relative transition-colors ${
              active
                ? 'text-[var(--color-primary)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            {active && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-[var(--color-primary)]" aria-hidden="true" />
            )}
            <span className={`text-xs font-semibold leading-none tracking-wide relative inline-flex items-center gap-1 ${active ? 'text-[var(--color-primary)]' : ''}`}>
              {item.label}
              {showBadge && (
                <span
                  className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold leading-none"
                  aria-hidden="true"
                >
                  {unreadActivityCount > 9 ? '9+' : unreadActivityCount}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
