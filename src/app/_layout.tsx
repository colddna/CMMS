import { Stack } from "expo-router";

// Root layout: every screen in the app sits inside this Stack, so screens
// opened later (e.g. an equipment detail page) slide in on top of the tabs.
export default function RootLayout() {
  return (
    <Stack>
      {/* The tab layout handles its own screens, so hide the stack's
          header for the (tabs) group only. */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}
