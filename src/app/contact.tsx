import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

const AMBER = "#FCBA28";
const RED = "#F87171";

// How long "Reload" shows the spinner before giving its answer.
const RELOAD_TIME = 1200;

// Header bar for this screen: dark, with an amber back arrow (the same
// as the equipment detail screen).
const HEADER_OPTIONS = {
  title: "Contact",
  headerStyle: { backgroundColor: "#121212" },
  headerTintColor: AMBER,
  headerTitleStyle: { color: "#F5F5F5" },
};

// Opened from the Contact card on the Settings page. There's no contact
// service to reach yet, so it always ends in the "Can't be reached"
// error; Reload tries again.
export default function ContactScreen() {
  const [isReloading, setIsReloading] = useState(false);

  // While reloading, wait a moment, then show the error again.
  useEffect(() => {
    if (!isReloading) return;
    const timer = setTimeout(() => setIsReloading(false), RELOAD_TIME);
    return () => clearTimeout(timer);
  }, [isReloading]);

  return (
    <View style={styles.container}>
      <Stack.Screen options={HEADER_OPTIONS} />

      {isReloading ? (
        <ActivityIndicator
          size="large"
          color={AMBER}
          accessibilityLabel="Reloading"
        />
      ) : (
        <View style={styles.errorBox} accessibilityRole="alert">
          <Text style={styles.errorTitle}>Can&apos;t be reached</Text>
          <Text style={styles.errorMessage}>
            Contact details aren&apos;t available right now.
          </Text>
          <Pressable
            onPress={() => setIsReloading(true)}
            accessibilityRole="button"
            accessibilityLabel="Reload"
            style={({ pressed }) => [
              styles.reloadButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.reloadText}>Reload</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  errorBox: {
    alignItems: "center",
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: RED,
    textAlign: "center",
  },
  errorMessage: {
    marginTop: 8,
    fontSize: 15,
    color: "#A3A3A3",
    textAlign: "center",
  },
  reloadButton: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AMBER,
    backgroundColor: "#1E1E1E",
  },
  reloadText: {
    fontSize: 16,
    fontWeight: "600",
    color: AMBER,
  },
  pressed: {
    opacity: 0.6,
  },
});
