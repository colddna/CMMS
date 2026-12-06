import AsyncStorage from "@react-native-async-storage/async-storage";

// Maintenance History has its own storage key, so clearing or deleting
// entries here never touches equipment or tasks.
const HISTORY_STORAGE_KEY = "maintenanceHistory";

export type HistoryEntry = {
  id: string;
  equipment: string;
  status: string;
  when: string;
};

// Placeholder entries shown until the history is first changed.
const DEFAULT_HISTORY: HistoryEntry[] = [
  { id: "1", equipment: "Air compressor", status: "Cleaned", when: "Today" },
  { id: "2", equipment: "Forklift", status: "Checked", when: "Yesterday" },
  { id: "3", equipment: "Conveyor belt", status: "Lubed", when: "2 days ago" },
  { id: "4", equipment: "HVAC unit", status: "Cleaned", when: "Last week" },
];

function isHistory(value: unknown): value is HistoryEntry[] {
  return (
    Array.isArray(value) &&
    value.every(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        typeof entry.id === "string" &&
        typeof entry.equipment === "string" &&
        typeof entry.status === "string" &&
        typeof entry.when === "string",
    )
  );
}

// The saved history, or the placeholder entries if nothing was saved
// yet. An empty saved list stays empty (it was cleared on purpose).
export async function loadHistory(): Promise<HistoryEntry[]> {
  try {
    const saved = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);
    if (saved !== null) {
      const parsed: unknown = JSON.parse(saved);
      if (isHistory(parsed)) return parsed;
    }
  } catch (error) {
    console.warn("Couldn't load the maintenance history:", error);
  }
  return DEFAULT_HISTORY;
}

export async function saveHistory(entries: HistoryEntry[]) {
  try {
    await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries));
  } catch (error) {
    console.warn("Couldn't save the maintenance history:", error);
  }
}
