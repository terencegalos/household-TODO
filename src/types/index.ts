export type TaskStatus = 'pending' | 'in-progress' | 'done' | 'overdue';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskCategory = 'cleaning' | 'laundry' | 'cooking' | 'maintenance' | 'shopping' | 'other';
export type UserRole = 'admin' | 'housekeeper' | 'family';
export type RecurringType = 'none' | 'daily' | 'weekly' | 'monthly';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar: string;
  color: string;
  pinHash?: string; // SHA-256 hex of PIN; undefined = no PIN required
}

export interface Reaction {
  emoji: string;
  label: string;
  userIds: string[];
}

export interface Comment {
  id: string;
  taskId: string;
  userId: string;
  text: string;
  createdAt: string;
  reactions: Reaction[];
}

export interface Task {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeIds: string[];
  dueDate: string;
  timeEstimate?: number; // minutes
  recurring: RecurringType;
  recurringDay?: number; // 0=Sunday, 1=Monday, ..., 6=Saturday; for weekly recurring
  notes: string;
  tags: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  reactions: Reaction[];
  commentCount: number;
  sortOrder: number;
}

export interface Note {
  id: string;
  taskId?: string;
  userId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityItem {
  id: string;
  type: 'created' | 'updated' | 'completed' | 'commented' | 'reacted' | 'assigned';
  taskId?: string;
  taskTitle?: string;
  userId: string;
  detail: string;
  createdAt: string;
}

export type AppView = 'dashboard' | 'tasks' | 'schedule' | 'notes' | 'activity';
