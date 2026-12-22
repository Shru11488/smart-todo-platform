export const categories = ["personal", "work", "learning", "other"] as const;
export const priorities = ["low", "medium", "high"] as const;
export const statuses = ["pending", "in_progress", "completed"] as const;

export type TaskCategory = (typeof categories)[number];
export type TaskPriority = (typeof priorities)[number];
export type TaskStatus = (typeof statuses)[number];

export interface Task {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  createdAt: string;
}

export type TaskDraft = Omit<Task, "id" | "createdAt">;
