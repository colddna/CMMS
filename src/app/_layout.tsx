import { Stack } from "expo-router";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

// Root layout: every screen in the app sits inside this Stack, so screens
// opened later (e.g. an equipment detail page) slide in on top of the tabs.
export default function RootLayout() {
  return (
    // Gestures (swipes) only work inside this root view, so it wraps
    // the whole app.
    <GestureHandlerRootView style={styles.root}>
      <Stack>
        {/* The tab layout handles its own screens, so hide the stack's
            header for the (tabs) group only. */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
