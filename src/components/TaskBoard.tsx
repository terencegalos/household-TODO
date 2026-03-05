'use client';

import { useState, useCallback } from 'react';
import {
  DndContext, closestCenter, PointerSensor, TouchSensor,
  useSensor, useSensors, DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext, useSortable, verticalListSortingStrategy, arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useApp } from '@/contexts/AppContext';
import { TaskCategory, TaskPriority, TaskStatus, Task } from '@/types';
import TaskCard from '@/components/TaskCard';
import TaskModal from './TaskModal';
import DaySlider from './DaySlider';
import { getTaskStatusForDate } from '@/lib/taskSchedule';

const STATUS_GROUPS: { status: TaskStatus | 'overdue'; label: string }[] = [
  { status: 'pending',     label: 'Pending'     },
  { status: 'in-progress', label: 'In Progress' },
  { status: 'overdue',     label: 'Overdue'     },
  { status: 'done',        label: 'Done'        },
];

type FilterView = 'list' | 'board';

// ── Sortable row for drag-and-drop ─────────────────────────────────────────
function SortableTaskRow({ task, onEdit, canReorder }: { task: Task; onEdit: (t: Task) => void; canReorder: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
  return (
    <div ref={setNodeRef} style={style} className="flex items-start gap-1">
      {/* Drag handle */}
      {canReorder && (
        <button
          {...attributes}
          {...listeners}
          className="mt-4 p-2 text-gray-300 dark:text-gray-600 hover:text-gray-500 cursor-grab active:cursor-grabbing touch-none shrink-0"
          aria-label="Drag to reorder"
          tabIndex={-1}
        >
          ⠿
        </button>
      )}
      <div className="flex-1 min-w-0">
        <TaskCard task={task} onEdit={onEdit} />
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────
export default function TaskBoard() {
  const { state, dispatch, filteredTasks, currentUser } = useApp();
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [view, setView] = useState<FilterView>('list');
  const canReorderList = currentUser.role === 'admin' || filteredTasks.every(task => task.assigneeIds.includes(currentUser.id));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } })
  );

  const getEffectiveStatus = (task: Task): TaskStatus | 'overdue' => {
    return getTaskStatusForDate(task, state.selectedDate);
  };

  const handleEdit = useCallback((task: Task) => {
    setEditingTask(task);
    setShowModal(true);
  }, []);

  const handleNew = () => {
    setEditingTask(null);
    setShowModal(true);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    if (!canReorderList) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const allIds = filteredTasks.map(t => t.id);
    const oldIdx = allIds.indexOf(String(active.id));
    const newIdx = allIds.indexOf(String(over.id));
    if (oldIdx === -1 || newIdx === -1) return;
    const reordered = arrayMove(allIds, oldIdx, newIdx);
    dispatch({ type: 'REORDER_TASKS', orderedIds: reordered });
  };

  return (
    <div className="space-y-4 fade-in">
      <DaySlider
        date={state.selectedDate}
        onChange={date => dispatch({ type: 'SET_SELECTED_DATE', date })}
      />

      {/* Filter bar */}
      <div className="bg-[var(--color-surface)] rounded-2xl p-3 shadow-sm border border-[var(--color-border-light)] dark:border-gray-800 space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <select
            value={state.filterStatus}
            onChange={e => dispatch({ type: 'SET_FILTER_STATUS', status: e.target.value as TaskStatus | 'overdue' | 'all' })}
            className="text-xs text-[var(--color-text-secondary)] bg-[var(--color-surface-raised)] rounded-xl px-3 py-2 outline-none shrink-0"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="in-progress">In Progress</option>
            <option value="done">Done</option>
            <option value="overdue">Overdue</option>
          </select>

          <select
            value={state.filterCategory}
            onChange={e => dispatch({ type: 'SET_FILTER_CATEGORY', category: e.target.value as TaskCategory | 'all' })}
            className="text-xs text-[var(--color-text-secondary)] bg-[var(--color-surface-raised)] rounded-xl px-3 py-2 outline-none shrink-0"
          >
            <option value="all">All Categories</option>
            <option value="cleaning">Cleaning</option>
            <option value="laundry">Laundry</option>
            <option value="cooking">Cooking</option>
            <option value="maintenance">Maintenance</option>
            <option value="shopping">Shopping</option>
            <option value="other">Other</option>
          </select>

          <select
            value={state.filterPriority}
            onChange={e => dispatch({ type: 'SET_FILTER_PRIORITY', priority: e.target.value as TaskPriority | 'all' })}
            className="text-xs text-[var(--color-text-secondary)] bg-[var(--color-surface-raised)] rounded-xl px-3 py-2 outline-none shrink-0"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex bg-[var(--color-surface-raised)] rounded-xl p-0.5">
            <button
              onClick={() => setView('list')}
              className={`px-3 py-1.5 rounded-[10px] text-xs font-semibold transition-all ${view === 'list' ? 'bg-[var(--color-surface)] shadow-sm text-[var(--color-primary)]' : 'text-[var(--color-text-secondary)]'}`}
            >
              List
            </button>
            <button
              onClick={() => setView('board')}
              className={`px-3 py-1.5 rounded-[10px] text-xs font-semibold transition-all ${view === 'board' ? 'bg-[var(--color-surface)] shadow-sm text-[var(--color-primary)]' : 'text-[var(--color-text-secondary)]'}`}
            >
              Board
            </button>
          </div>
          <span className="text-xs text-[var(--color-text-muted)]">
            {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''}
            {view === 'list' && canReorderList && filteredTasks.length > 1 && <span className="ml-1 opacity-60">· drag ⠿ to reorder</span>}
          </span>
        </div>
      </div>

      {/* List view — sortable */}
      {view === 'list' && (
        filteredTasks.length === 0 ? (
          <div className="text-center py-12 text-[var(--color-text-muted)]">
            <p className="text-base font-semibold text-[var(--color-text)]">No tasks for this day</p>
            <p className="text-sm mt-1">Try another date or tap + to add a task.</p>
          </div>
        ) : !canReorderList ? (
          <div className="space-y-2">
            {filteredTasks.map(task => (
              <TaskCard key={task.id} task={task} onEdit={handleEdit} />
            ))}
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={filteredTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {filteredTasks.map(task => (
                  <SortableTaskRow key={task.id} task={task} onEdit={handleEdit} canReorder={canReorderList} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )
      )}

      {/* Board view */}
      {view === 'board' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {STATUS_GROUPS.map(group => {
            const groupTasks = filteredTasks.filter(t => getEffectiveStatus(t) === group.status);
            return (
              <div key={group.status} className="bg-[var(--color-surface)] rounded-3xl p-3 shadow-sm border border-[var(--color-border-light)] dark:border-gray-800">
                <h3 className="font-semibold text-xs mb-3 flex items-center gap-2 uppercase tracking-widest text-[var(--color-text-muted)]">
                  {group.label}
                  <span className="ml-auto bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] text-xs px-2 py-0.5 rounded-full font-semibold">
                    {groupTasks.length}
                  </span>
                </h3>
                <div className="space-y-2">
                  {groupTasks.length === 0 ? (
                    <p className="text-xs text-[var(--color-text-muted)] text-center py-4">Nothing here</p>
                  ) : (
                    groupTasks.map(task => (
                      <button
                        key={task.id}
                        onClick={() => handleEdit(task)}
                        className="w-full text-left bg-[var(--color-surface-raised)] rounded-2xl p-3 hover:bg-[var(--color-primary-lighter)] transition-colors text-[var(--color-text)]"
                      >
                        <p className="text-sm font-medium truncate">{task.title}</p>
                        {task.dueDate && (
                          <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                            📅 {new Date(task.dueDate + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </p>
                        )}
                        <div className="flex gap-1 mt-1.5 flex-wrap">
                          {task.assigneeIds.map(uid => {
                            const u = state.users.find(u => u.id === uid);
                            return u ? <span key={uid} title={u.name} className="text-sm">{u.avatar}</span> : null;
                          })}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FAB */}
      <button
        onClick={handleNew}
        className="fixed right-5 bottom-24 z-30 bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] text-white w-16 h-16 rounded-full shadow-[var(--shadow-xl)] flex items-center justify-center text-3xl hover:scale-110 active:scale-95 transition-transform"
        aria-label="Add task"
      >
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-7-7h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg>
      </button>

      {showModal && (
        <TaskModal
          task={editingTask}
          onClose={() => { setShowModal(false); setEditingTask(null); }}
        />
      )}
    </div>
  );
}
