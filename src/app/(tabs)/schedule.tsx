import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Frequency = "Daily" | "Weekly" | "Monthly";

type ScheduledTask = {
  id: string;
  equipment: string;
  task: string;
  frequency: Frequency;
};

// Hard-coded for this scaffold; real schedules come later.
const TASKS: ScheduledTask[] = [
  {
    id: "1",
    equipment: "Air compressor",
    task: "Drain tank",
    frequency: "Daily",
  },
  {
    id: "2",
    equipment: "Forklift",
    task: "Check tire pressure",
    frequency: "Weekly",
  },
  {
    id: "3",
    equipment: "Conveyor belt",
    task: "Lubricate rollers",
    frequency: "Weekly",
  },
  {
    id: "4",
    equipment: "HVAC unit",
    task: "Replace filter",
    frequency: "Monthly",
  },
  { id: "5", equipment: "Generator", task: "Load test", frequency: "Monthly" },
];

const FILTERS = ["All", "Daily", "Weekly", "Monthly"] as const;
type Filter = (typeof FILTERS)[number];

export default function ScheduleScreen() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("All");

  // Matches the chosen frequency and the typed text (equipment or task).
  const query = search.trim().toLowerCase();
  const visibleTasks = TASKS.filter(
    (item) =>
      (filter === "All" || item.frequency === filter) &&
      (item.equipment.toLowerCase().includes(query) ||
        item.task.toLowerCase().includes(query)),
  );

  return (
    // No header above, so pad the top; the tab bar handles the bottom.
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

      <View style={styles.list}>
        {visibleTasks.map((item) => (
          <View key={item.id} style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{item.equipment}</Text>
              <Text style={styles.rowTask}>{item.task}</Text>
            </View>
            <Text style={styles.frequency}>{item.frequency}</Text>
          </View>
        ))}
        {visibleTasks.length === 0 && (
          <Text style={styles.empty}>No scheduled tasks match.</Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    marginTop: 12,
    gap: 8,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  chipActive: {
    backgroundColor: "#FCBA28",
    borderColor: "#FCBA28",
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
    marginTop: 20,
    gap: 12,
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
  frequency: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FCBA28",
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
