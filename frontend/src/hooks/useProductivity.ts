import { useEffect, useState } from "react";
import type { Task, TaskDraft } from "../types/task";
import { categories, priorities, statuses } from "../types/task";

const TASKS_KEY = "smart-todo.tasks.v1";
const THEME_KEY = "smart-todo.theme";

interface StoredTasks {
  tasks: Task[];
  warning: string | null;
}

function isTask(value: unknown): value is Task {
  if (!value || typeof value !== "object") return false;
  const task = value as Record<string, unknown>;
  const validDate = task.dueDate === null || isDateKey(task.dueDate);
  return typeof task.id === "string" &&
    task.id.length > 0 &&
    typeof task.title === "string" &&
    task.title.trim().length > 0 &&
    typeof task.description === "string" &&
    task.description.length <= 5000 &&
    categories.includes(task.category as (typeof categories)[number]) &&
    priorities.includes(task.priority as (typeof priorities)[number]) &&
    statuses.includes(task.status as (typeof statuses)[number]) &&
    validDate &&
    typeof task.createdAt === "string" &&
    !Number.isNaN(Date.parse(task.createdAt));
}

function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const date = new Date(year, month - 1, day, 12);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function readTasks(): StoredTasks {
  try {
    const stored = window.localStorage.getItem(TASKS_KEY);
    if (!stored) return { tasks: [], warning: null };
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      return { tasks: [], warning: "Saved task data could not be read and has been reset." };
    }
    const validTasks = parsed.filter(isTask);
    return {
      tasks: validTasks,
      warning: validTasks.length === parsed.length ? null : "Some invalid saved task data was skipped.",
    };
  } catch {
    return { tasks: [], warning: "Saved task data could not be read and has been reset." };
  }
}

function readTheme(): "light" | "dark" {
  try {
    return window.localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function useProductivity() {
  const [storedTasks] = useState(readTasks);
  const [tasks, setTasks] = useState<Task[]>(storedTasks.tasks);
  const [theme, setTheme] = useState<"light" | "dark">(readTheme);
  const [storageError, setStorageError] = useState<string | null>(storedTasks.warning);

  useEffect(() => {
    try {
      window.localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
      setStorageError(null);
    } catch {
      setStorageError("Your changes could not be saved in this browser. Check your storage settings.");
    }
  }, [tasks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      setStorageError("Your theme preference could not be saved in this browser.");
    }
  }, [theme]);

  function createTask(draft: TaskDraft) {
    const task: Task = { ...draft, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    setTasks((current) => [task, ...current]);
  }

  function updateTask(id: string, changes: TaskDraft) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, ...changes } : task));
  }

  function deleteTask(id: string) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  function clearTasks() {
    setTasks([]);
  }

  return {
    tasks,
    theme,
    setTheme,
    toggleTheme: () => setTheme((current) => current === "light" ? "dark" : "light"),
    createTask,
    updateTask,
    deleteTask,
    clearTasks,
    storageError,
  };
}
