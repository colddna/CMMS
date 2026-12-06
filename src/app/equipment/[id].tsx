import { Stack, useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { useEffect, useRef, useState } from "react";
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from "react-native";

import ConfirmDialog from "@/components/ConfirmDialog";
import EquipmentDetails, {
  isBlank,
  type EquipmentFields,
} from "@/components/EquipmentDetails";
import PhotoPrompt from "@/components/PhotoPrompt";
import { deletePhoto } from "@/lib/photos";
import TaskRow from "@/components/TaskRow";
import type { Equipment, MaintenanceTask } from "@/data/equipment";
import { loadEquipmentList, updateEquipment } from "@/lib/equipmentList";
import { addHistoryEntry, formatTimestamp } from "@/lib/history";
import { updateReminders } from "@/lib/reminders";
import { loadAllTasks, saveTasks } from "@/lib/tasks";

const AMBER = "#FCBA28";

// Placeholder picture until each item has its own photo.
const PLACEHOLDER_IMAGE = require("@/assets/images/icon.png");

// The home tab's address. This version's typed routes only list it as
// "/(tabs)/index", but navigating there shows that text in the browser's
// address bar, so use the real address "/" instead.
const HOME = "/" as Href;

// Choices for "When is it needed?".
const WHEN_CHOICES = ["Daily", "Weekly", "Monthly", "Yearly"];

// Compares two bits of text, ignoring capitals and extra spaces.
function sameText(a: string, b: string) {
  const tidy = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();
  return tidy(a) === tidy(b);
}

// Header bar for this screen: dark, with an amber back arrow.
const HEADER_OPTIONS = {
  title: "Equipment",
  headerStyle: { backgroundColor: "#121212" },
  headerTintColor: AMBER,
  headerTitleStyle: { color: "#F5F5F5" },
};

export default function EquipmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  // undefined while loading, null if no equipment has this id.
  const [item, setItem] = useState<Equipment | null | undefined>(undefined);
  const [tasks, setTasks] = useState<MaintenanceTask[]>([]);
  // Adding waits for the load, so a new task can't replace saved ones.
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const headerHeight = useHeaderHeight();
  const scrollRef = useRef<ScrollViewInstance>(null);
  // Where the "add task" box sits in the scrolling content.
  const taskFormY = useRef(0);

  // Once the keyboard is up, scroll the "add task" box into view so it
  // isn't hidden behind the keyboard.
  useEffect(() => {
    if (!isAdding) return;
    const subscription = Keyboard.addListener("keyboardDidShow", () => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, taskFormY.current - 16),
        animated: true,
      });
    });
    return () => subscription.remove();
  }, [isAdding]);
  const [newTask, setNewTask] = useState("");
  const [newWhen, setNewWhen] = useState("");
  const [isPhotoPromptOpen, setIsPhotoPromptOpen] = useState(false);
  // The task a swipe asked to delete (its place in the list), or null.
  // The task a tap asked to mark done (its place in the list), or null.
  const [pendingDoneIndex, setPendingDoneIndex] = useState<number | null>(null);
  const [pendingDeleteIndex, setPendingDeleteIndex] = useState<number | null>(
    null,
  );

  const itemId = item?.id;

  // Find this item in the saved equipment list (which includes newly
  // added equipment), plus its saved tasks.
  useEffect(() => {
    // Ignore a load that finishes after leaving this screen.
    let isCurrent = true;
    Promise.all([loadEquipmentList(), loadAllTasks()]).then(
      ([list, savedTasks]) => {
        if (!isCurrent) return;
        const found = list.find((entry) => entry.id === id) ?? null;
        setItem(found);
        if (found) setTasks(savedTasks[found.id] ?? found.tasks);
        setHasLoaded(true);
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [id]);

  // "Save details" on the details card. Saving a new piece of
  // equipment for the first time offers to add its photo.
  function saveDetails(fields: EquipmentFields) {
    if (!item) return;
    const updated = { ...item, ...fields };
    setItem(updated);
    updateEquipment(updated);
    if (isBlank(item) && !item.photoUri) setIsPhotoPromptOpen(true);
  }

  function savePhoto(uri: string) {
    if (!item) return;
    deletePhoto(item.photoUri); // the photo being replaced, if any
    const updated = { ...item, photoUri: uri };
    setItem(updated);
    updateEquipment(updated);
  }

  // Back to the list. Opened straight from a link (web), there's no
  // screen to go back to, so go to the home tab instead.
  function close() {
    if (router.canGoBack()) router.back();
    else router.replace(HOME);
  }

  // Same name and same "when" as a task this equipment already has
  // (ignoring capitals and extra spaces) means it's a repeat.
  const isDuplicate = tasks.some(
    (task) => sameText(task.name, newTask) && sameText(task.when, newWhen),
  );
  const canSaveTask = newTask.trim() !== "" && !isDuplicate;

  function saveTask() {
    // Tidy extra spaces: "  drain   tank " is saved as "drain tank".
    const name = newTask.trim().replace(/\s+/g, " ");
    if (!canSaveTask || !itemId) return;
    const updated = [...tasks, { name, when: newWhen.trim() }];
    setTasks(updated);
    // Once saved, make sure there's a reminder for this task's repeat.
    saveTasks(itemId, updated).then(updateReminders);
    setNewTask("");
    setNewWhen("");
    setIsAdding(false);
  }

  function cancelTask() {
    setNewTask("");
    setNewWhen("");
    setIsAdding(false);
  }

  // "Yes" on "Mark as done?": note when it was done (for the due count;
  // the task itself looks the same), log it in Maintenance History with
  // a date and time, and go to the History page.
  async function confirmDone() {
    if (pendingDoneIndex === null || !itemId || !item) return;
    const task = tasks[pendingDoneIndex];
    const now = new Date();
    const updated = tasks.map((t, index) =>
      index === pendingDoneIndex ? { ...t, lastDone: now.toISOString() } : t,
    );
    setTasks(updated);
    setPendingDoneIndex(null);
    await Promise.all([
      saveTasks(itemId, updated),
      addHistoryEntry({
        equipment: item.title,
        task: task.name,
        status: "Completed",
        when: formatTimestamp(now),
      }),
    ]);
    router.push("/history");
  }

  // "Yes" on the pop-up: remove the task and save the shorter list.
  function confirmDelete() {
    if (pendingDeleteIndex === null || !itemId) return;
    const updated = tasks.filter((_, index) => index !== pendingDeleteIndex);
    setTasks(updated);
    // Drops the reminder if this was the last task with its repeat.
    saveTasks(itemId, updated).then(updateReminders);
    setPendingDeleteIndex(null);
  }

  if (item === undefined) {
    // Still loading (a split second).
    return (
      <View style={styles.container}>
        <Stack.Screen options={HEADER_OPTIONS} />
      </View>
    );
  }

  if (item === null) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={HEADER_OPTIONS} />
        <Text style={styles.notFound}>Equipment not found.</Text>
        <Pressable
          onPress={close}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.closeButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.closeText}>Close Equipment</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      // The header sits above this screen; count it, or iOS stops short.
      keyboardVerticalOffset={headerHeight}
    >
      <Stack.Screen options={HEADER_OPTIONS} />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Tap the picture to add or change the photo. */}
        <Pressable
          onPress={() => setIsPhotoPromptOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={item.photoUri ? "Change photo" : "Add photo"}
          style={({ pressed }) => [
            styles.photoButton,
            pressed && styles.pressed,
          ]}
        >
          <Image
            source={item.photoUri ? { uri: item.photoUri } : PLACEHOLDER_IMAGE}
            style={styles.image}
            accessibilityIgnoresInvertColors
          />
          <Text style={styles.photoLabel}>
            {item.photoUri ? "Change photo" : "Add photo"}
          </Text>
        </Pressable>
        <Text style={styles.title}>{item.title}</Text>

        <EquipmentDetails item={item} onSave={saveDetails} />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Maintenance tasks</Text>
          {!isAdding && (
            <Pressable
              onPress={() => setIsAdding(true)}
              disabled={!hasLoaded}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.addButton,
                !hasLoaded && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.addText}>+ Add task</Text>
            </Pressable>
          )}
        </View>

        {isAdding && (
          <View
            style={styles.form}
            onLayout={(event) => {
              taskFormY.current = event.nativeEvent.layout.y;
            }}
          >
            <TextInput
              value={newTask}
              onChangeText={setNewTask}
              onSubmitEditing={saveTask}
              placeholder="Task name, e.g. Check belts"
              placeholderTextColor="#737373"
              accessibilityLabel="New task name"
              autoFocus
              returnKeyType="done"
              style={styles.input}
            />

            <Text style={styles.whenLabel}>When is it needed?</Text>
            <View style={styles.whenChoices} accessibilityRole="radiogroup">
              {WHEN_CHOICES.map((choice) => {
                const isSelected = newWhen === choice;
                return (
                  <Pressable
                    key={choice}
                    // Tap the selected one again to clear it.
                    onPress={() => setNewWhen(isSelected ? "" : choice)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    style={({ pressed }) => [
                      styles.whenChip,
                      isSelected && styles.whenChipSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.whenChipText,
                        isSelected && styles.whenChipTextSelected,
                      ]}
                    >
                      {choice}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {isDuplicate && (
              <Text style={styles.duplicate} accessibilityLiveRegion="polite">
                This task is already on the list.
              </Text>
            )}
            <View style={styles.formButtons}>
              <Pressable
                onPress={cancelTask}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.cancelButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={saveTask}
                disabled={!canSaveTask}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.saveButton,
                  !canSaveTask && styles.disabled,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.saveText}>Save task</Text>
              </Pressable>
            </View>
          </View>
        )}

        <View style={styles.taskList}>
          {tasks.map((task, index) => (
            <TaskRow
              key={`${index}-${task.name}`}
              name={task.name}
              when={task.when}
              index={index}
              onRequestDone={setPendingDoneIndex}
              onRequestDelete={setPendingDeleteIndex}
            />
          ))}
          {tasks.length === 0 && (
            <Text style={styles.empty}>No tasks yet.</Text>
          )}
        </View>

        <Pressable
          onPress={() => router.push("/history")}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.historyCard,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.historyText}>
            <Text style={styles.historyTitle}>Maintenance History</Text>
            <Text style={styles.historySubtitle}>
              View previous service records
            </Text>
          </View>
          <Text style={styles.chevron}>&gt;</Text>
        </Pressable>

        <Pressable
          onPress={close}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.closeButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.closeText}>Close Equipment</Text>
        </Pressable>
      </ScrollView>

      {isPhotoPromptOpen && (
        <PhotoPrompt
          equipmentName={item.title}
          onPhoto={savePhoto}
          onClose={() => setIsPhotoPromptOpen(false)}
        />
      )}

      {pendingDoneIndex !== null && (
        <ConfirmDialog
          title="Mark as done?"
          message={`Service/maintenance "${tasks[pendingDoneIndex].name}" on ${item.title} will be logged as completed in Maintenance History.`}
          confirmLabel="Yes"
          cancelLabel="No"
          onConfirm={confirmDone}
          tone="positive"
          onCancel={() => setPendingDoneIndex(null)}
        />
      )}

      {pendingDeleteIndex !== null && (
        <ConfirmDialog
          title="Delete this task?"
          message={`"${tasks[pendingDeleteIndex].name}" will be removed from ${item.title}.`}
          confirmLabel="Yes"
          cancelLabel="No"
          onConfirm={confirmDelete}
          onCancel={() => setPendingDeleteIndex(null)}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  photoButton: {
    alignSelf: "center",
    alignItems: "center",
  },
  photoLabel: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "600",
    color: AMBER,
  },
  image: {
    alignSelf: "center",
    width: 120,
    height: 120,
    borderRadius: 24,
  },
  title: {
    marginTop: 16,
    fontSize: 30,
    fontWeight: "700",
    color: "#F5F5F5",
    textAlign: "center",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 28,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#F5F5F5",
  },
  addButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: AMBER,
  },
  addText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#121212",
  },
  form: {
    marginTop: 12,
    padding: 14,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AMBER,
    gap: 10,
  },
  input: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    color: "#F5F5F5",
    backgroundColor: "#121212",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  duplicate: {
    fontSize: 14,
    fontWeight: "600",
    color: "#F87171",
  },
  whenLabel: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: "#A3A3A3",
  },
  whenChoices: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  whenChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  whenChipSelected: {
    backgroundColor: AMBER,
    borderColor: AMBER,
  },
  whenChipText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#D4D4D4",
  },
  whenChipTextSelected: {
    color: "#121212",
  },
  formButtons: {
    flexDirection: "row",
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  cancelText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  saveButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: AMBER,
  },
  saveText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#121212",
  },
  disabled: {
    opacity: 0.4,
  },
  taskList: {
    marginTop: 12,
    gap: 10,
  },
  empty: {
    fontSize: 15,
    color: "#737373",
  },
  historyCard: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 28,
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  historyText: {
    flex: 1,
    marginRight: 12,
  },
  historyTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  historySubtitle: {
    marginTop: 2,
    fontSize: 14,
    color: "#A3A3A3",
  },
  chevron: {
    fontSize: 22,
    fontWeight: "700",
    color: AMBER,
  },
  closeButton: {
    alignItems: "center",
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  closeText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  notFound: {
    marginTop: 40,
    marginHorizontal: 20,
    fontSize: 17,
    color: "#A3A3A3",
    textAlign: "center",
  },
  pressed: {
    opacity: 0.6,
  },
});
