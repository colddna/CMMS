import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { loadEquipmentList } from "@/lib/equipmentList";
import { loadHistory } from "@/lib/history";
import { loadAllTasks } from "@/lib/tasks";

const AMBER = "#FCBA28";

// The gear from the splash screen, so the two match.
const GEAR_IMAGE = require("@/assets/images/splash-icon.png");

// The spinner stays at least this long, so it doesn't just flash.
const MIN_LOADING_TIME = 1000;

type Props = {
  // Called once loading is done, to go into the app.
  onReady: () => void;
};

// Shown over the app each time it starts: "Are you ready?" with a
// button. Tapping it shows a spinner on the button while the saved data
// is read, then goes into the app.
export default function WelcomeScreen({ onReady }: Props) {
  const [isLoading, setIsLoading] = useState(false);

  async function start() {
    setIsLoading(true);
    // Read the saved equipment, tasks and history once, so storage is
    // ready before the first screen asks for it.
    await Promise.all([
      loadEquipmentList(),
      loadAllTasks(),
      loadHistory(),
      new Promise((resolve) => setTimeout(resolve, MIN_LOADING_TIME)),
    ]);
    onReady();
  }

  return (
    <View style={styles.container}>
      <Image
        source={GEAR_IMAGE}
        style={styles.gear}
        accessibilityIgnoresInvertColors
      />
      <Text style={styles.title}>CMMS</Text>
      <Text style={styles.question}>Are you ready?</Text>

      <Pressable
        onPress={start}
        disabled={isLoading}
        accessibilityRole="button"
        accessibilityLabel={isLoading ? "Loading" : "I'm ready"}
        accessibilityState={{ busy: isLoading, disabled: isLoading }}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        {isLoading ? (
          <ActivityIndicator color="#121212" />
        ) : (
          <Text style={styles.buttonText}>I&apos;m ready</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  // Covers the whole app until "I'm ready" is done.
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#121212",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  gear: {
    width: 140,
    height: 140,
  },
  title: {
    marginTop: 20,
    fontSize: 34,
    fontWeight: "700",
    color: "#F5F5F5",
  },
  question: {
    marginTop: 8,
    fontSize: 20,
    color: "#A3A3A3",
  },
  // Fixed size, so the spinner doesn't make the button jump.
  button: {
    marginTop: 32,
    width: 200,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 26,
    backgroundColor: AMBER,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#121212",
  },
  pressed: {
    opacity: 0.7,
  },
});
