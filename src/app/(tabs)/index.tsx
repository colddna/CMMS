import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Section = {
  id: string;
  title: string;
  completedToday: boolean;
};

// Hard-coded for this scaffold; real data comes later.
const INITIAL_SECTIONS: Section[] = [
  { id: "equipment", title: "Equipment", completedToday: false },
  { id: "schedule", title: "Schedule", completedToday: false },
  { id: "history", title: "History", completedToday: false },
  { id: "settings", title: "Settings", completedToday: false },
];

// Placeholder picture for every row until each has its own icon.
const PLACEHOLDER_IMAGE = require("@/assets/images/icon.png");

export default function EquipmentScreen() {
  const [sections, setSections] = useState(INITIAL_SECTIONS);

  // Flip one row's Done state.
  function toggleDone(id: string) {
    setSections((current) =>
      current.map((section) =>
        section.id === id
          ? { ...section, completedToday: !section.completedToday }
          : section,
      ),
    );
  }

  return (
    // No header above, so pad the top; the tab bar handles the bottom.
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <Text style={styles.title}>My Equipment</Text>
      <Text style={styles.subtitle}>
        Keeping you on track and your equipment.
      </Text>

      <View style={styles.list}>
        {sections.map((section) => (
          // The card is a plain View: the row's Pressable and the Done
          // button sit side by side (a button can't go inside a button).
          <View key={section.id} style={styles.card}>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.cardMain,
                pressed && styles.pressed,
              ]}
            >
              <Image
                source={PLACEHOLDER_IMAGE}
                style={styles.cardImage}
                accessibilityIgnoresInvertColors
              />
              <Text style={styles.cardTitle}>{section.title}</Text>
            </Pressable>
            <Pressable
              onPress={() => toggleDone(section.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: section.completedToday }}
              accessibilityLabel={`Mark ${section.title} done`}
              style={({ pressed }) => [
                styles.doneButton,
                section.completedToday && styles.doneButtonActive,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.doneText,
                  section.completedToday && styles.doneTextActive,
                ]}
              >
                Done
              </Text>
            </Pressable>
          </View>
        ))}

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
        >
          <Text style={styles.addText}>+ Add equipment</Text>
        </Pressable>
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
  subtitle: {
    marginTop: 4,
    fontSize: 16,
    color: "#A3A3A3",
    textAlign: "center",
  },
  list: {
    marginTop: 28,
    gap: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  cardMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  cardImage: {
    width: 40,
    height: 40,
    borderRadius: 8,
  },
  cardTitle: {
    flex: 1,
    marginHorizontal: 14,
    fontSize: 17,
    color: "#F5F5F5",
  },
  doneButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FCBA28",
  },
  doneButtonActive: {
    backgroundColor: "#FCBA28",
  },
  doneText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FCBA28",
  },
  doneTextActive: {
    color: "#121212",
  },
  addButton: {
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#FCBA28",
  },
  addText: {
    fontSize: 17,
    fontWeight: "700",
    color: "#121212",
  },
  pressed: {
    opacity: 0.6,
  },
});
