import AsyncStorage from "@react-native-async-storage/async-storage";

import type { MaintenanceTask } from "@/data/equipment";

// All equipment tasks are saved together under one key, as
// { "air-compressor": [{ name: "Drain tank", when: "Daily" }, ...], ... }.
const TASKS_STORAGE_KEY = "equipmentTasks";

export type SavedTasks = Record<string, MaintenanceTask[]>;

// Turns a saved task list into tasks with a name and a "when". Tasks
// saved before "when" existed were plain names, so they get "".
export function toTasks(value: unknown): MaintenanceTask[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((task): MaintenanceTask[] => {
    if (typeof task === "string") return [{ name: task, when: "" }];
    if (
      typeof task === "object" &&
      task !== null &&
      typeof task.name === "string"
    ) {
      const when = typeof task.when === "string" ? task.when : "";
      return typeof task.lastDone === "string"
        ? [{ name: task.name, when, lastDone: task.lastDone }]
        : [{ name: task.name, when }];
    }
    return [];
  });
}

function toSavedTasks(value: unknown): SavedTasks | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const result: SavedTasks = {};
  for (const [id, tasks] of Object.entries(value)) {
    result[id] = toTasks(tasks);
  }
  return result;
}

// Every saved task list. Equipment with nothing saved yet isn't in it,
// so callers fall back to the demo tasks for those.
export async function loadAllTasks(): Promise<SavedTasks> {
  try {
    const saved = await AsyncStorage.getItem(TASKS_STORAGE_KEY);
    if (saved !== null) {
      const parsed: unknown = JSON.parse(saved);
      const tasks = toSavedTasks(parsed);
      if (tasks) return tasks;
    }
  } catch (error) {
    console.warn("Couldn't load saved tasks:", error);
  }
  return {};
}

// Saves run one after another, so two quick saves can't overwrite
// each other's changes.
let saveQueue: Promise<void> = Promise.resolve();

// Saves one piece of equipment's task list, keeping everyone else's.
export function saveTasks(equipmentId: string, tasks: MaintenanceTask[]) {
  saveQueue = saveQueue.then(async () => {
    try {
      const all = await loadAllTasks();
      all[equipmentId] = tasks;
      await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(all));
    } catch (error) {
      console.warn("Couldn't save tasks:", error);
    }
  });
  return saveQueue;
}

// Forgets one piece of equipment's tasks (used when it's deleted).
export function removeTasks(equipmentId: string) {
  saveQueue = saveQueue.then(async () => {
    try {
      const all = await loadAllTasks();
      delete all[equipmentId];
      await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(all));
    } catch (error) {
      console.warn("Couldn't remove tasks:", error);
    }
  });
  return saveQueue;
}

// Forgets every piece of equipment's tasks (used by "Delete all data").
export function clearAllTasks() {
  saveQueue = saveQueue.then(async () => {
    try {
      await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify({}));
    } catch (error) {
      console.warn("Couldn't clear tasks:", error);
    }
  });
  return saveQueue;
}
