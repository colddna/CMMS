import { Stack, useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import ConfirmDialog from "@/components/ConfirmDialog";
import TaskRow from "@/components/TaskRow";
import { findEquipment, type EquipmentStatus } from "@/data/equipment";
import { loadAllTasks, saveTasks } from "@/lib/tasks";

const AMBER = "#FCBA28";

// Placeholder picture until each item has its own photo.
const PLACEHOLDER_IMAGE = require("@/assets/images/icon.png");

// The home tab's address. This version's typed routes only list it as
// "/(tabs)/index", but navigating there shows that text in the browser's
// address bar, so use the real address "/" instead.
const HOME = "/" as Href;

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
  const item = findEquipment(id);

  // Starts with the demo tasks, then switches to the saved list (if any)
  // once it has loaded from AsyncStorage.
  const [tasks, setTasks] = useState(item?.tasks ?? []);
  // Adding waits for the load, so a new task can't replace saved ones.
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [newTask, setNewTask] = useState("");
  // The task a swipe asked to delete (its place in the list), or null.
  const [pendingDeleteIndex, setPendingDeleteIndex] = useState<number | null>(
    null,
  );

  const itemId = item?.id;
  useEffect(() => {
    if (!itemId) return;
    // Ignore a load that finishes after leaving this screen.
    let isCurrent = true;
    loadAllTasks().then((saved) => {
      if (!isCurrent) return;
      const savedTasks = saved[itemId];
      if (savedTasks) setTasks(savedTasks);
      setHasLoaded(true);
    });
    return () => {
      isCurrent = false;
    };
  }, [itemId]);

  // Back to the list. Opened straight from a link (web), there's no
  // screen to go back to, so go to the home tab instead.
  function close() {
    if (router.canGoBack()) router.back();
    else router.replace(HOME);
  }

  function saveTask() {
    const name = newTask.trim();
    if (name === "" || !itemId) return;
    const updated = [...tasks, name];
    setTasks(updated);
    saveTasks(itemId, updated);
    setNewTask("");
    setIsAdding(false);
  }

  function cancelTask() {
    setNewTask("");
    setIsAdding(false);
  }

  // "Yes" on the pop-up: remove the task and save the shorter list.
  function confirmDelete() {
    if (pendingDeleteIndex === null || !itemId) return;
    const updated = tasks.filter((_, index) => index !== pendingDeleteIndex);
    setTasks(updated);
    saveTasks(itemId, updated);
    setPendingDeleteIndex(null);
  }

  if (!item) {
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
    >
      <Stack.Screen options={HEADER_OPTIONS} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Image
          source={PLACEHOLDER_IMAGE}
          style={styles.image}
          accessibilityIgnoresInvertColors
        />
        <Text style={styles.title}>{item.title}</Text>

        {/* Two columns: identifier + serial on the left,
            location + status on the right. */}
        <View style={styles.details}>
          <View style={styles.column}>
            <Text style={styles.label}>Equipment identifier</Text>
            <Text style={styles.value}>{item.identifier}</Text>
            <Text style={[styles.label, styles.labelSpaced]}>
              Serial number
            </Text>
            <Text style={styles.value}>{item.serialNumber}</Text>
          </View>
          <View style={[styles.column, styles.columnRight]}>
            <Text style={styles.label}>Location</Text>
            <Text style={styles.value}>{item.location}</Text>
            <Text style={[styles.label, styles.labelSpaced]}>Status</Text>
            <Text style={[styles.value, STATUS_STYLES[item.status]]}>
              {item.status}
            </Text>
          </View>
        </View>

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
          <View style={styles.form}>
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
                disabled={newTask.trim() === ""}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.saveButton,
                  newTask.trim() === "" && styles.disabled,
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
              key={`${index}-${task}`}
              name={task}
              index={index}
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

      {pendingDeleteIndex !== null && (
        <ConfirmDialog
          title="Delete this task?"
          message={`"${tasks[pendingDeleteIndex]}" will be removed from ${item.title}.`}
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
  details: {
    flexDirection: "row",
    marginTop: 24,
    padding: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  column: {
    flex: 1,
  },
  columnRight: {
    alignItems: "flex-end",
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: "#737373",
  },
  labelSpaced: {
    marginTop: 14,
  },
  value: {
    marginTop: 2,
    fontSize: 17,
    color: "#F5F5F5",
  },
  statusOperational: {
    color: "#4ADE80",
  },
  statusNeedsService: {
    color: AMBER,
  },
  statusDown: {
    color: "#F87171",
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

// Status text color: green when running, amber when due, red when down.
const STATUS_STYLES: Record<EquipmentStatus, object> = {
  Operational: styles.statusOperational,
  "Needs service": styles.statusNeedsService,
  Down: styles.statusDown,
};
