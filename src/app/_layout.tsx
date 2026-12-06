import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import WelcomeScreen from "@/components/WelcomeScreen";

// Root layout: every screen in the app sits inside this Stack, so screens
// opened later (e.g. an equipment detail page) slide in on top of the tabs.
export default function RootLayout() {
  // The "Are you ready?" screen covers the app until its button is done.
  const [hasStarted, setHasStarted] = useState(false);

  return (
    // Gestures (swipes) only work inside this root view, so it wraps
    // the whole app.
    <GestureHandlerRootView style={styles.root}>
      <Stack>
        {/* The tab layout handles its own screens, so hide the stack's
            header for the (tabs) group only. */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
      {!hasStarted && <WelcomeScreen onReady={() => setHasStarted(true)} />}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
