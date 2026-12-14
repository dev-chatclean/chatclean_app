import type { Task, TaskPriority, TaskStatus } from './taskTypes';

export const TASK_TYPES = ['call', 'meeting', 'follow_up', 'email', 'visit', 'other'] as const;
export const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export const STATUSES = ['pending', 'in_progress', 'done'] as const;
export const RECURRENCES = ['never', 'daily', 'weekly', 'monthly'] as const;
// The reminder options of the request: none, 15 min, 30 min, 1 h and 1 day before.
export const REMINDERS = [null, 15, 30, 60, 1440] as const;
export const DURATIONS = [15, 30, 60, 120] as const;

export const PRIORITY_COLORS: Record<TaskPriority, string> = {
  low: '#8B8D98',
  medium: '#3E63DD',
  high: '#F76B15',
  urgent: '#E5484D',
};

export const STATUS_COLORS: Record<TaskStatus, string> = {
  pending: '#8B8D98',
  in_progress: '#3E63DD',
  done: '#30A46C',
};

const DAY_MS = 24 * 60 * 60 * 1000;

export const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export const taskDate = (task: Task) => new Date(task.due_at * 1000);

export const isOverdue = (task: Task) =>
  task.status !== 'done' &&
  (task.all_day
    ? startOfDay(taskDate(task)) < startOfDay(new Date())
    : taskDate(task) < new Date());

export const formatTaskTime = (task: Task) =>
  task.all_day
    ? null
    : taskDate(task).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export const dayKey = (date: Date) => startOfDay(date).toISOString();
