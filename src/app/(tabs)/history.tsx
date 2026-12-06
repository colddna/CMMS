import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Placeholder rows: each piece of equipment and its latest status.
const HISTORY = [
  { id: "1", equipment: "Air compressor", status: "Cleaned", when: "Today" },
  { id: "2", equipment: "Forklift", status: "Checked", when: "Yesterday" },
  { id: "3", equipment: "Conveyor belt", status: "Lubed", when: "2 days ago" },
  { id: "4", equipment: "HVAC unit", status: "Cleaned", when: "Last week" },
];

export default function HistoryScreen() {
  return (
    // No header above, so pad the top; the tab bar handles the bottom.
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <Text style={styles.title}>Maintenance History</Text>

      <View style={styles.list}>
        {HISTORY.map((item) => (
          <View key={item.id} style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{item.equipment}</Text>
              <Text style={styles.when}>{item.when}</Text>
            </View>
            <Text style={styles.status}>{item.status}</Text>
          </View>
        ))}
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
  list: {
    marginTop: 28,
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
  when: {
    marginTop: 2,
    fontSize: 14,
    color: "#A3A3A3",
  },
  status: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    fontSize: 14,
    fontWeight: "600",
    color: "#4ADE80",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#4ADE80",
    overflow: "hidden",
  },
});
