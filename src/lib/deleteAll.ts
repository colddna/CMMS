import { saveEquipmentList } from "@/lib/equipmentList";
import { saveHistory } from "@/lib/history";
import { deleteAllPhotos } from "@/lib/photos";
import { updateReminders } from "@/lib/reminders";
import { clearAllTasks } from "@/lib/tasks";

// "Delete all data" on the Settings page: every piece of equipment, its
// tasks and photos, and the maintenance history. Empty lists are saved
// (rather than nothing), so the demo equipment and sample history don't
// come back.
export async function deleteAllData() {
  deleteAllPhotos();
  await Promise.all([saveEquipmentList([]), clearAllTasks(), saveHistory([])]);
  // No tasks are left, so this cancels every reminder.
  await updateReminders();
}
