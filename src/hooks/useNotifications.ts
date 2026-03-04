'use client';

import { useEffect, useRef, useCallback } from 'react';
import type { Task } from '@/types';

const POLL_INTERVAL = 5 * 60 * 1000; // 5 minutes
const NOTIFIED_KEY = 'hk-notified-tasks';

function getNotifiedSet(): Set<string> {
  try {
    const raw = localStorage.getItem(NOTIFIED_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch { return new Set(); }
}

function saveNotifiedSet(set: Set<string>) {
  try { localStorage.setItem(NOTIFIED_KEY, JSON.stringify([...set])); } catch { /* ignore */ }
}

export function useNotifications(tasks: Task[], enabled: boolean) {
  const permissionRef = useRef<NotificationPermission>('default');

  // Request permission once
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') { permissionRef.current = 'granted'; return true; }
    if (Notification.permission === 'denied') return false;
    const result = await Notification.requestPermission();
    permissionRef.current = result;
    return result === 'granted';
  }, []);

  const checkOverdue = useCallback(() => {
    if (permissionRef.current !== 'granted') return;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const notified = getNotifiedSet();

    const overdueTasks = tasks.filter(t =>
      t.dueDate &&
      t.status !== 'done' &&
      new Date(t.dueDate + 'T00:00:00') < today &&
      !notified.has(t.id)
    );

    overdueTasks.forEach(task => {
      new Notification('⚠️ Overdue task', {
        body: `"${task.title}" was due on ${new Date(task.dueDate + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`,
        icon: '/favicon.ico',
        tag: `hk-${task.id}`,
      });
      notified.add(task.id);
    });

    if (overdueTasks.length > 0) saveNotifiedSet(notified);
  }, [tasks]);

  // Notify when tasks due TODAY are starting soon
  const checkDueToday = useCallback(() => {
    if (permissionRef.current !== 'granted') return;
    const today = new Date().toISOString().split('T')[0];
    const notified = getNotifiedSet();

    const dueTodayTasks = tasks.filter(t =>
      t.dueDate === today &&
      t.status === 'pending' &&
      !notified.has(`today-${t.id}`)
    );

    if (dueTodayTasks.length > 0) {
      new Notification(`📌 ${dueTodayTasks.length} task${dueTodayTasks.length > 1 ? 's' : ''} due today`, {
        body: dueTodayTasks.map(t => `• ${t.title}`).join('\n'),
        icon: '/favicon.ico',
        tag: 'hk-due-today',
      });
      dueTodayTasks.forEach(t => notified.add(`today-${t.id}`));
      saveNotifiedSet(notified);
    }
  }, [tasks]);

  useEffect(() => {
    if (!enabled) return;
    // Initial trigger after short delay (let DOM settle)
    const init = setTimeout(async () => {
      await requestPermission();
      checkOverdue();
      checkDueToday();
    }, 2000);

    const interval = setInterval(() => {
      checkOverdue();
      checkDueToday();
    }, POLL_INTERVAL);

    return () => { clearTimeout(init); clearInterval(interval); };
  }, [enabled, checkOverdue, checkDueToday, requestPermission]);

  return { requestPermission };
}
