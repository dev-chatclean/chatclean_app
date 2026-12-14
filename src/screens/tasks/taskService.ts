import { apiService } from '@/services/APIService';
import type { AccountScopedRequestConfig } from '@/services/APIService';

import type { Task, TaskInput } from './taskTypes';

// Servers without the tasks module answer 404; the screen then shows its "not available" state.
const QUIET: AccountScopedRequestConfig = { quietStatuses: [404] };

export const fetchTasks = async (from: Date, to: Date) => {
  const { data } = await apiService.get<{ payload: Task[] }>('tasks', {
    ...QUIET,
    params: { from: Math.floor(from.getTime() / 1000), to: Math.floor(to.getTime() / 1000) },
  });
  return data.payload;
};

export const createTask = async (task: TaskInput) => {
  const { data } = await apiService.post<Task>('tasks', { task });
  return data;
};

export const updateTask = async (taskId: number, task: Partial<TaskInput>) => {
  const { data } = await apiService.put<Task>(`tasks/${taskId}`, { task });
  return data;
};

export const deleteTask = async (taskId: number) => {
  await apiService.delete(`tasks/${taskId}`);
};
