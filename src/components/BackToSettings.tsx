import { router, type Href } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

const AMBER = "#FCBA28";

type BackToSettingsProps = {
  // Where to go back to, and what the button says. Settings by default.
  href?: Href;
  label?: string;
};

// Header back button. dismissTo goes back to the screen when it's
// underneath, and opens it otherwise (after a page refresh, or a
// redirect to the login page), so it always works.
export default function BackToSettings({
  href = "/settings",
  label = "Settings",
}: BackToSettingsProps) {
  return (
    <Pressable
      onPress={() => router.dismissTo(href)}
      accessibilityRole="button"
      accessibilityLabel={`Back to ${label}`}
      hitSlop={12}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text style={styles.chevron}>‹</Text>
      <Text style={styles.label}>{label}</Text>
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
