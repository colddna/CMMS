import AsyncStorage from "@react-native-async-storage/async-storage";

// All equipment tasks are saved together under one key, as
// { "air-compressor": ["Drain tank", ...], "forklift": [...] }.
const TASKS_STORAGE_KEY = "equipmentTasks";

export type SavedTasks = Record<string, string[]>;

function isSavedTasks(value: unknown): value is SavedTasks {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every(
    (tasks) =>
      Array.isArray(tasks) && tasks.every((task) => typeof task === "string"),
  );
}

// Every saved task list. Equipment with nothing saved yet isn't in it,
// so callers fall back to the demo tasks for those.
export async function loadAllTasks(): Promise<SavedTasks> {
  try {
    const saved = await AsyncStorage.getItem(TASKS_STORAGE_KEY);
    if (saved !== null) {
      const parsed: unknown = JSON.parse(saved);
      if (isSavedTasks(parsed)) return parsed;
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
export function saveTasks(equipmentId: string, tasks: string[]) {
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
