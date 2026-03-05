'use client';

import React, { createContext, useContext, useReducer, useEffect, useCallback, useRef } from 'react';
import {
  Task, User, Comment, Note, ActivityItem, AppView,
  TaskStatus, TaskPriority, TaskCategory, Reaction
} from '@/types';
import { getTaskStatusForDate, isTaskScheduledForDate, toDateKey } from '@/lib/taskSchedule';

// ── State & Actions ────────────────────────────────────────────────────────
interface AppState {
  tasks: Task[];
  users: User[];
  comments: Comment[];
  notes: Note[];
  activity: ActivityItem[];
  currentUserId: string;
  view: AppView;
  darkMode: boolean;
  searchQuery: string;
  filterStatus: TaskStatus | 'overdue' | 'all';
  filterCategory: TaskCategory | 'all';
  filterPriority: TaskPriority | 'all';
  selectedDate: string;
  apiReady: boolean;
  loggedIn: boolean;
  activityReadAt: Record<string, string>; // userId -> ISO timestamp
}

type Action =
  | { type: 'SET_VIEW'; view: AppView }
  | { type: 'TOGGLE_DARK' }
  | { type: 'SET_SEARCH'; query: string }
  | { type: 'SET_FILTER_STATUS'; status: TaskStatus | 'overdue' | 'all' }
  | { type: 'SET_FILTER_CATEGORY'; category: TaskCategory | 'all' }
  | { type: 'SET_FILTER_PRIORITY'; priority: TaskPriority | 'all' }
  | { type: 'SET_SELECTED_DATE'; date: string }
  | { type: 'ADD_TASK'; task: Task }
  | { type: 'UPDATE_TASK'; task: Task }
  | { type: 'DELETE_TASK'; id: string }
  | { type: 'REORDER_TASKS'; orderedIds: string[] }
  | { type: 'ADD_COMMENT'; comment: Comment }
  | { type: 'REACT_TASK'; taskId: string; emoji: string; label: string; userId: string }
  | { type: 'REACT_COMMENT'; commentId: string; emoji: string; label: string; userId: string }
  | { type: 'ADD_NOTE'; note: Note }
  | { type: 'UPDATE_NOTE'; note: Note }
  | { type: 'DELETE_NOTE'; id: string }
  | { type: 'ADD_ACTIVITY'; item: ActivityItem }
  | { type: 'MARK_ACTIVITY_READ'; userId: string; at: string }
  | { type: 'SET_LOGGED_IN'; loggedIn: boolean }
  | { type: 'HYDRATE'; state: Partial<AppState> };

function toggleReaction(reactions: Reaction[], emoji: string, label: string, userId: string): Reaction[] {
  const existing = reactions.find(r => r.emoji === emoji);
  if (existing) {
    const hasUser = existing.userIds.includes(userId);
    const updated = hasUser
      ? existing.userIds.filter(id => id !== userId)
      : [...existing.userIds, userId];
    if (updated.length === 0) return reactions.filter(r => r.emoji !== emoji);
    return reactions.map(r => r.emoji === emoji ? { ...r, userIds: updated } : r);
  }
  return [...reactions, { emoji, label, userIds: [userId] }];
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'HYDRATE': return { ...state, ...action.state, apiReady: true };
    case 'SET_VIEW': return { ...state, view: action.view };
    case 'TOGGLE_DARK': return { ...state, darkMode: !state.darkMode };
    case 'SET_SEARCH': return { ...state, searchQuery: action.query };
    case 'SET_FILTER_STATUS': return { ...state, filterStatus: action.status };
    case 'SET_FILTER_CATEGORY': return { ...state, filterCategory: action.category };
    case 'SET_FILTER_PRIORITY': return { ...state, filterPriority: action.priority };
    case 'SET_SELECTED_DATE': return { ...state, selectedDate: action.date };
    case 'SET_LOGGED_IN': return { ...state, loggedIn: action.loggedIn };
    case 'ADD_TASK': return { ...state, tasks: [action.task, ...state.tasks] };
    case 'UPDATE_TASK': return { ...state, tasks: state.tasks.map(t => t.id === action.task.id ? action.task : t) };
    case 'DELETE_TASK': return { ...state, tasks: state.tasks.filter(t => t.id !== action.id) };
    case 'REORDER_TASKS': {
      const order = action.orderedIds;
      const sorted = [...state.tasks].sort((a, b) => {
        const ai = order.indexOf(a.id);
        const bi = order.indexOf(b.id);
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
      });
      return { ...state, tasks: sorted };
    }
    case 'ADD_COMMENT':
      return {
        ...state,
        comments: [...state.comments, action.comment],
        tasks: state.tasks.map(t => t.id === action.comment.taskId ? { ...t, commentCount: t.commentCount + 1 } : t),
      };
    case 'REACT_TASK':
      return {
        ...state,
        tasks: state.tasks.map(t =>
          t.id === action.taskId
            ? { ...t, reactions: toggleReaction(t.reactions, action.emoji, action.label, action.userId) }
            : t
        ),
      };
    case 'REACT_COMMENT':
      return {
        ...state,
        comments: state.comments.map(c =>
          c.id === action.commentId
            ? { ...c, reactions: toggleReaction(c.reactions, action.emoji, action.label, action.userId) }
            : c
        ),
      };
    case 'ADD_NOTE': return { ...state, notes: [action.note, ...state.notes] };
    case 'UPDATE_NOTE': return { ...state, notes: state.notes.map(n => n.id === action.note.id ? action.note : n) };
    case 'DELETE_NOTE': return { ...state, notes: state.notes.filter(n => n.id !== action.id) };
    case 'ADD_ACTIVITY': return { ...state, activity: [action.item, ...state.activity].slice(0, 100) };
    case 'MARK_ACTIVITY_READ': return { ...state, activityReadAt: { ...state.activityReadAt, [action.userId]: action.at } };
    default: return state;
  }
}

const INITIAL_STATE: AppState = {
  tasks: [], users: [], comments: [], notes: [], activity: [],
  currentUserId: '',
  view: 'dashboard',
  darkMode: false,
  searchQuery: '',
  filterStatus: 'all',
  filterCategory: 'all',
  filterPriority: 'all',
  selectedDate: toDateKey(new Date()),
  apiReady: false,
  loggedIn: false,
  activityReadAt: {},
};

// ── API fire-and-forget ────────────────────────────────────────────────────
const headers = { 'Content-Type': 'application/json' };
const post  = (url: string, body: unknown) => fetch(url, { method: 'POST',   headers, body: JSON.stringify(body) }).catch(console.error);
const patch = (url: string, body: unknown) => fetch(url, { method: 'PATCH',  headers, body: JSON.stringify(body) }).catch(console.error);
const del   = (url: string)               => fetch(url, { method: 'DELETE',  headers }).catch(console.error);

function syncToApi(action: Action) {
  switch (action.type) {
    case 'ADD_TASK':    post('/api/tasks', action.task); break;
    case 'UPDATE_TASK': patch(`/api/tasks/${action.task.id}`, action.task); break;
    case 'DELETE_TASK': del(`/api/tasks/${action.id}`); break;
    case 'REORDER_TASKS': post('/api/tasks/reorder', { orderedIds: action.orderedIds }); break;
    case 'ADD_COMMENT': post('/api/comments', action.comment); break;
    case 'REACT_TASK':
      post(`/api/tasks/${action.taskId}/reactions`, { emoji: action.emoji, label: action.label, userId: action.userId }); break;
    case 'REACT_COMMENT':
      post(`/api/comments/${action.commentId}/reactions`, { emoji: action.emoji, label: action.label, userId: action.userId }); break;
    case 'ADD_NOTE':    post('/api/notes', action.note); break;
    case 'UPDATE_NOTE': patch(`/api/notes/${action.note.id}`, action.note); break;
    case 'DELETE_NOTE': del(`/api/notes/${action.id}`); break;
    case 'ADD_ACTIVITY': post('/api/activity', action.item); break;
  }
}

// ── Context ────────────────────────────────────────────────────────────────
interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  currentUser: User;
  getUserById: (id: string) => User | undefined;
  getTaskComments: (taskId: string) => Comment[];
  filteredTasks: Task[];
  stats: { total: number; done: number; inProgress: number; pending: number; overdue: number };
  unreadActivityCount: number;
  login: (userId: string, pin?: string) => Promise<string | null>;
  logout: () => void;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, INITIAL_STATE);
  const initialized = useRef(false);

  const hydrateFromApi = useCallback(async () => {
    const res = await fetch('/api/data');
    if (res.status === 401) {
      rawDispatch({
        type: 'HYDRATE',
        state: {
          loggedIn: false,
          currentUserId: '',
          tasks: [],
          users: [],
          comments: [],
          notes: [],
          activity: [],
        },
      });
      return false;
    }
    if (!res.ok) throw new Error('Failed to load app data');

    const data = await res.json() as {
      tasks?: Task[];
      users?: User[];
      comments?: Comment[];
      notes?: Note[];
      activity?: ActivityItem[];
      sessionUserId?: string;
    };

    rawDispatch({
      type: 'HYDRATE',
      state: {
        tasks: data.tasks ?? [],
        users: data.users ?? [],
        comments: data.comments ?? [],
        notes: data.notes ?? [],
        activity: data.activity ?? [],
        currentUserId: data.sessionUserId ?? '',
        loggedIn: Boolean(data.sessionUserId),
      },
    });
    return true;
  }, []);

  // Wrapped dispatch: update state + sync to API
  const dispatch = useCallback((action: Action) => {
    rawDispatch(action);
    syncToApi(action);
  }, []);

  // On mount: restore session, then load data from API
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const dark = localStorage.getItem('hk-dark') === '1';
    const storedReadAt = localStorage.getItem('hk-activity-read-at');
    const activityReadAt = storedReadAt ? (JSON.parse(storedReadAt) as Record<string, string>) : {};
    rawDispatch({ type: 'HYDRATE', state: { darkMode: dark, activityReadAt } });

    hydrateFromApi().catch(() => {
      rawDispatch({
        type: 'HYDRATE',
        state: {
          loggedIn: false,
          currentUserId: '',
          tasks: [],
          users: [],
          comments: [],
          notes: [],
          activity: [],
        },
      });
    });
  }, [hydrateFromApi]);

  // Persist dark mode preference
  useEffect(() => {
    localStorage.setItem('hk-dark', state.darkMode ? '1' : '0');
    document.documentElement.classList.toggle('dark', state.darkMode);
  }, [state.darkMode]);

  // Persist activity read timestamps
  useEffect(() => {
    if (Object.keys(state.activityReadAt).length > 0) {
      localStorage.setItem('hk-activity-read-at', JSON.stringify(state.activityReadAt));
    }
  }, [state.activityReadAt]);

  // ── Auth helpers ──────────────────────────────────────────────────────────
  const login = useCallback(async (userId: string, pin = ''): Promise<string | null> => {
    const res = await fetch('/api/auth/users', {
      method: 'POST', headers, body: JSON.stringify({ userId, pin }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return (body as { error?: string }).error ?? 'Login failed';
    }
    await hydrateFromApi();
    return null; // success
  }, [hydrateFromApi]);

  const logout = useCallback(() => {
    void fetch('/api/auth/logout', { method: 'POST' }).catch(console.error);
    localStorage.removeItem('hk-session');
    rawDispatch({ type: 'HYDRATE', state: { loggedIn: false, currentUserId: '', tasks: [], users: [], comments: [], notes: [], activity: [] } });
  }, []);

  const refreshData = useCallback(async () => {
    await hydrateFromApi();
  }, [hydrateFromApi]);

  // ── Derived values ────────────────────────────────────────────────────────
  const currentUser = state.users.find(u => u.id === state.currentUserId) ?? (state.users[0] ?? { id: '', name: '', role: 'family', avatar: '👤', color: 'gray' } as User);
  const getUserById = useCallback((id: string) => state.users.find(u => u.id === id), [state.users]);
  const getTaskComments = useCallback((taskId: string) => state.comments.filter(c => c.taskId === taskId), [state.comments]);

  const filteredTasks = state.tasks.filter(task => {
    if (!isTaskScheduledForDate(task, state.selectedDate)) return false;

    const q = state.searchQuery.toLowerCase();
    if (q && !task.title.toLowerCase().includes(q) && !task.description.toLowerCase().includes(q) && !task.tags.some(t => t.toLowerCase().includes(q))) return false;
    const effectiveStatus = getTaskStatusForDate(task, state.selectedDate);
    if (state.filterStatus !== 'all' && effectiveStatus !== state.filterStatus) return false;
    if (state.filterCategory !== 'all' && task.category !== state.filterCategory) return false;
    if (state.filterPriority !== 'all' && task.priority !== state.filterPriority) return false;
    return true;
  });

  const dayTasks = state.tasks.filter(task => isTaskScheduledForDate(task, state.selectedDate));

  const stats = {
    total: dayTasks.length,
    done: dayTasks.filter(t => getTaskStatusForDate(t, state.selectedDate) === 'done').length,
    inProgress: dayTasks.filter(t => getTaskStatusForDate(t, state.selectedDate) === 'in-progress').length,
    pending: dayTasks.filter(t => getTaskStatusForDate(t, state.selectedDate) === 'pending').length,
    overdue: dayTasks.filter(t => getTaskStatusForDate(t, state.selectedDate) === 'overdue').length,
  };

  const unreadActivityCount = state.currentUserId
    ? state.activity.filter(item => {
        if (item.userId === state.currentUserId) return false;
        const readAt = state.activityReadAt[state.currentUserId];
        if (!readAt) return true;
        return new Date(item.createdAt) > new Date(readAt);
      }).length
    : 0;

  return (
    <AppContext.Provider value={{ state, dispatch, currentUser, getUserById, getTaskComments, filteredTasks, stats, unreadActivityCount, login, logout, refreshData }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
