import { router } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

const AMBER = "#FCBA28";

// Header button for the Server tasks and Log in screens. dismissTo goes
// back to Settings when it's underneath, and opens it otherwise (after a
// page refresh, or a redirect to the login page), so it always works.
export default function BackToSettings() {
  return (
    <Pressable
      onPress={() => router.dismissTo("/settings")}
      accessibilityRole="button"
      accessibilityLabel="Back to Settings"
      hitSlop={12}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text style={styles.chevron}>‹</Text>
      <Text style={styles.label}>Settings</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingRight: 8,
  },
  chevron: {
    fontSize: 28,
    lineHeight: 30,
    color: AMBER,
  },
  label: {
    fontSize: 17,
    color: AMBER,
  },
  pressed: {
    opacity: 0.6,
  },
});
