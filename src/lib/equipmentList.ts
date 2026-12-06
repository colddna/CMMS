import AsyncStorage from "@react-native-async-storage/async-storage";

import { EQUIPMENT, type Equipment } from "@/data/equipment";
import { toTasks } from "@/lib/tasks";

// The equipment list (after any deletions) is saved under this key.
// Nothing saved yet means "first launch": use the demo equipment.
const EQUIPMENT_STORAGE_KEY = "equipmentList";

function isEquipmentList(value: unknown): value is Equipment[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.identifier === "string" &&
        typeof item.serialNumber === "string" &&
        typeof item.location === "string" &&
        typeof item.status === "string" &&
        Array.isArray(item.tasks),
    )
  );
}

export async function loadEquipmentList(): Promise<Equipment[]> {
  try {
    const saved = await AsyncStorage.getItem(EQUIPMENT_STORAGE_KEY);
    if (saved !== null) {
      const parsed: unknown = JSON.parse(saved);
      // Older saves stored tasks as plain names; bring them up to date.
      if (isEquipmentList(parsed)) {
        return parsed.map((item) => ({ ...item, tasks: toTasks(item.tasks) }));
      }
    }
  } catch (error) {
    console.warn("Couldn't load the equipment list:", error);
  }
  return EQUIPMENT;
}

export async function saveEquipmentList(list: Equipment[]) {
  try {
    await AsyncStorage.setItem(EQUIPMENT_STORAGE_KEY, JSON.stringify(list));
  } catch (error) {
    console.warn("Couldn't save the equipment list:", error);
  }
}

// A new piece of equipment with just a name; the other details are
// filled in later on its detail screen.
export function createEquipment(title: string): Equipment {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "equipment";
  return {
    // The time part keeps two items with the same name apart.
    id: `${slug}-${Date.now().toString(36)}`,
    title,
    completedToday: false,
    identifier: "",
    serialNumber: "",
    location: "",
    status: "Operational",
    tasks: [],
  };
}

// Replaces one saved item with its edited version.
export async function updateEquipment(updated: Equipment) {
  const list = await loadEquipmentList();
  await saveEquipmentList(
    list.map((item) => (item.id === updated.id ? updated : item)),
  );
}
