'use client';

import { AppProvider, useApp } from '@/contexts/AppContext';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import Dashboard from '@/components/Dashboard';
import TaskBoard from '@/components/TaskBoard';
import ScheduleView from '@/components/ScheduleView';
import NotesView from '@/components/NotesView';
import ActivityFeed from '@/components/ActivityFeed';
import Welcome from '@/components/Welcome';
import Login from '@/components/Login';
import { useNotifications } from '@/hooks/useNotifications';

function AppShell() {
  const { state } = useApp();
  useNotifications(state.tasks, state.loggedIn);

  if (!state.apiReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-gray-900 dark:to-gray-950">
        <div className="text-center">
          <div className="text-6xl animate-pulse mb-4">🏠</div>
          <p className="text-gray-500 dark:text-gray-400 font-medium">Loading…</p>
        </div>
      </div>
    );
  }

  if (!state.loggedIn) return <Login />;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pb-nav max-w-2xl mx-auto w-full px-4 pt-4">
        {state.view === 'dashboard' && <Dashboard />}
        {state.view === 'tasks'     && <TaskBoard />}
        {state.view === 'schedule'  && <ScheduleView />}
        {state.view === 'notes'     && <NotesView />}
        {state.view === 'activity'  && <ActivityFeed />}
      </main>
      <BottomNav />
      <Welcome />
    </div>
  );
}

export default function Home() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}


