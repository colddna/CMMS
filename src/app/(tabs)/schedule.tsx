import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { isDue } from "@/lib/due";
import { loadEquipmentList } from "@/lib/equipmentList";
import { loadAllTasks } from "@/lib/tasks";

const AMBER = "#FCBA28";

// One line of the schedule: a task and the equipment it belongs to.
type ScheduledTask = {
  key: string;
  equipmentId: string;
  equipment: string;
  task: string;
  when: string;
  due: boolean;
};

const FILTERS = ["All", "Daily", "Weekly", "Monthly", "Yearly"] as const;
type Filter = (typeof FILTERS)[number];

// The running list of every maintenance task on every piece of
// equipment. It's read-only: tasks are added and deleted on each
// equipment's detail screen (tap a task here to go there).
export default function ScheduleScreen() {
  const router = useRouter();
  const [tasks, setTasks] = useState<ScheduledTask[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("All");

  // Reload each time this tab is opened, so tasks added or deleted on a
  // detail screen show up.
  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;
      Promise.all([loadEquipmentList(), loadAllTasks()]).then(
        ([equipment, savedTasks]) => {
          if (!isCurrent) return;
          const now = new Date();
          setTasks(
            equipment.flatMap((item) =>
              (savedTasks[item.id] ?? item.tasks).map((task, index) => ({
                key: `${item.id}-${index}`,
                equipmentId: item.id,
                equipment: item.title,
                task: task.name,
                when: task.when,
                due: isDue(task, now),
              })),
            ),
          );
          setHasLoaded(true);
        },
      );
      return () => {
        isCurrent = false;
      };
    }, []),
  );

  // Matches the chosen frequency and the typed text (equipment or task).
  const query = search.trim().toLowerCase();
  const visibleTasks = tasks.filter(
    (item) =>
      (filter === "All" || item.when === filter) &&
      (item.equipment.toLowerCase().includes(query) ||
        item.task.toLowerCase().includes(query)),
  );

  let emptyMessage = "No scheduled tasks match.";
  if (tasks.length === 0) {
    emptyMessage = "No maintenance tasks yet. Add them on an equipment page.";
  }

  return (
    // The filter box brings up the keyboard; this shrinks the screen to
    // fit above it, so the list can still scroll into view.
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.keyboard}
    >
      {/* No header above, so pad the top; the tab bar handles the bottom. */}
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <Text style={styles.title}>Maintenance schedule</Text>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Filter by equipment or task"
          placeholderTextColor="#737373"
          accessibilityLabel="Filter schedule"
          style={styles.search}
        />

        <View style={styles.filters}>
          {FILTERS.map((option) => (
            <Pressable
              key={option}
              onPress={() => setFilter(option)}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === option }}
              style={({ pressed }) => [
                styles.chip,
                filter === option && styles.chipActive,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  filter === option && styles.chipTextActive,
                ]}
              >
                {option}
              </Text>
            </Pressable>
          ))}
        </View>

        <FlatList
          data={visibleTasks}
          keyExtractor={(item) => item.key}
          renderItem={({ item }) => (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/equipment/[id]",
                  params: { id: item.equipmentId },
                })
              }
              accessibilityRole="button"
              accessibilityLabel={[
                item.equipment,
                item.task,
                item.when,
                item.due ? "due" : "",
              ]
                .filter(Boolean)
                .join(", ")}
              accessibilityHint="Opens this equipment"
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>{item.equipment}</Text>
                <Text style={styles.rowTask}>{item.task}</Text>
              </View>
              <View style={styles.rowEnd}>
                <Text style={styles.frequency}>{item.when || "Not set"}</Text>
                {item.due && <Text style={styles.dueBadge}>Due</Text>}
              </View>
            </Pressable>
          )}
          ItemSeparatorComponent={RowGap}
          ListEmptyComponent={
            hasLoaded ? (
              <Text style={styles.empty}>{emptyMessage}</Text>
            ) : undefined
          }
          style={styles.list}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
        />
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

// Space between rows.
function RowGap() {
  return <View style={styles.gap} />;
}

const styles = StyleSheet.create({
  keyboard: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: "#121212",
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  title: {
    fontSize: 34,
    fontWeight: "700",
    color: "#F5F5F5",
    textAlign: "center",
  },
  search: {
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    color: "#F5F5F5",
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 12,
    gap: 8,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  chipActive: {
    backgroundColor: AMBER,
    borderColor: AMBER,
  },
  chipText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#A3A3A3",
  },
  chipTextActive: {
    color: "#121212",
  },
  list: {
    flex: 1,
    marginTop: 20,
  },
  listContent: {
    paddingBottom: 24,
  },
  gap: {
    height: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  rowText: {
    flex: 1,
    marginRight: 12,
  },
  rowTitle: {
    fontSize: 17,
    color: "#F5F5F5",
  },
  rowTask: {
    marginTop: 2,
    fontSize: 14,
    color: "#A3A3A3",
  },
  rowEnd: {
    alignItems: "flex-end",
    gap: 6,
  },
  frequency: {
    fontSize: 14,
    fontWeight: "600",
    color: AMBER,
  },
  dueBadge: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    fontSize: 12,
    fontWeight: "700",
    color: "#121212",
    backgroundColor: AMBER,
    borderRadius: 999,
    overflow: "hidden",
  },
  empty: {
    marginTop: 12,
    fontSize: 15,
    color: "#737373",
    textAlign: "center",
  },
  pressed: {
    opacity: 0.6,
  },
});
