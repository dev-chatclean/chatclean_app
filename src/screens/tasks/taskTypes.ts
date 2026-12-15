// ChatClean (CCV2-121): shapes of api/v1/accounts/:id/tasks.

export type TaskType = 'call' | 'meeting' | 'follow_up' | 'email' | 'visit' | 'other';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'pending' | 'in_progress' | 'done';
export type TaskRecurrence = 'never' | 'daily' | 'weekly' | 'monthly';

export interface Task {
  id: number;
  title: string;
  description: string | null;
  task_type: TaskType;
  priority: TaskPriority;
  status: TaskStatus;
  recurrence: TaskRecurrence;
  due_at: number;
  all_day: boolean;
  duration_minutes: number | null;
  remind_before_minutes: number | null;
  completed_at: number | null;
  created_by_id: number;
  user: { id: number; name: string; thumbnail: string | null };
  contact: { id: number; name: string | null } | null;
}

export interface TaskInput {
  title: string;
  description: string;
  task_type: TaskType;
  priority: TaskPriority;
  status: TaskStatus;
  recurrence: TaskRecurrence;
  due_at: string;
  all_day: boolean;
  duration_minutes: number | null;
  remind_before_minutes: number | null;
  user_id: number;
}
