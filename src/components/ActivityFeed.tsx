'use client';

import { useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { ActivityItem } from '@/types';

const TYPE_ICONS: Record<ActivityItem['type'], string> = {
  created:  '✨',
  updated:  '✏️',
  completed:'✅',
  commented:'💬',
  reacted:  '🎉',
  assigned: '👤',
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h ago`;
  if (h < 48) return 'yesterday';
  return `${Math.floor(h / 24)}d ago`;
}

export default function ActivityFeed() {
  const { state, dispatch, currentUser, getUserById } = useApp();

  // Mark all activity as read when this view is open
  useEffect(() => {
    if (!currentUser.id) return;
    dispatch({ type: 'MARK_ACTIVITY_READ', userId: currentUser.id, at: new Date().toISOString() });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser.id]);

  const readAt = state.activityReadAt[currentUser.id];

  const isUnread = (item: ActivityItem) =>
    item.userId !== currentUser.id && (!readAt || new Date(item.createdAt) > new Date(readAt));

  // Group by date
  const groups: Record<string, typeof state.activity> = {};
  for (const item of state.activity) {
    const d = new Date(item.createdAt).toDateString();
    if (!groups[d]) groups[d] = [];
    groups[d].push(item);
  }

  return (
    <div className="space-y-4 fade-in">
      <div className="bg-gradient-to-r from-violet-500 to-indigo-600 rounded-3xl p-4 text-white shadow-[var(--shadow-lg)]">
        <h2 className="font-bold text-lg">💬 Activity Feed</h2>
        <p className="text-sm opacity-80 mt-0.5">{state.activity.length} recent updates</p>
      </div>

      {Object.entries(groups).map(([date, items]) => (
        <div key={date} className="space-y-2">
          <h3 className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wide px-1">
            {date === new Date().toDateString() ? 'Today' : date === new Date(Date.now() - 86400000).toDateString() ? 'Yesterday' : date}
          </h3>
          {items.map(item => {
            const user = getUserById(item.userId);
            return (
              <article key={item.id} className={`fade-in bg-[var(--color-surface)] rounded-2xl p-4 shadow-[var(--shadow-sm)] border flex gap-3 ${
                  isUnread(item)
                    ? 'border-indigo-300 dark:border-indigo-700'
                    : 'border-[var(--color-border-light)] dark:border-gray-800'
                }`}>
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-[var(--color-primary-lighter)] flex items-center justify-center text-lg shrink-0" aria-hidden="true">
                  {user?.avatar ?? '👤'}
                </div>
                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm">
                      <span className="font-semibold">{user?.name.split(' ')[0] ?? 'Someone'}</span>
                      <span className="text-[var(--color-text-muted)]"> {item.detail} </span>
                      {item.taskTitle && (
                        <span className="font-medium text-[var(--color-primary)]">&ldquo;{item.taskTitle}&rdquo;</span>
                      )}
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isUnread(item) && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 text-[9px] font-bold uppercase tracking-wide">
                          New
                        </span>
                      )}
                      <span className="text-2xl" aria-hidden="true">{TYPE_ICONS[item.type]}</span>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)] mt-1">{timeAgo(item.createdAt)}</p>
                  {/* Role badge */}
                  {user && (
                    <span className="text-[10px] bg-gray-100 dark:bg-gray-800 text-[var(--color-text-muted)] px-2 py-0.5 rounded-full mt-1 inline-block capitalize">
                      {user.role}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ))}

      {state.activity.length === 0 && (
        <div className="text-center py-16 text-[var(--color-text-muted)]" role="status">
          <div className="text-5xl mb-3" aria-hidden="true">📭</div>
          <p className="font-medium">No activity yet</p>
          <p className="text-sm">Start adding and completing tasks!</p>
        </div>
      )}
    </div>
  );
}
