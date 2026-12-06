import AsyncStorage from "@react-native-async-storage/async-storage";

import { EQUIPMENT, type Equipment } from "@/data/equipment";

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
      if (isEquipmentList(parsed)) return parsed;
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
