import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ConfirmDialog from "@/components/ConfirmDialog";
import { deleteAllData } from "@/lib/deleteAll";
import {
  loadRemindersOn,
  turnRemindersOff,
  turnRemindersOn,
} from "@/lib/reminders";

const RED = "#F87171";
const GREEN = "#22C55E";

// A row that only shows a value; nothing to tap.
const ABOUT = { label: "About", value: "CMMS 1.0.0" };

export default function SettingsScreen() {
  const router = useRouter();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const [remindersOn, setRemindersOn] = useState(false);
  // Shown under the Reminders card, e.g. "Reminders work on your phone."
  const [reminderMessage, setReminderMessage] = useState<string | null>(null);
  // The "Allow reminders?" pop-up is open.
  const [isAskingReminders, setIsAskingReminders] = useState(false);

  // Show the switch the way it was left.
  useEffect(() => {
    loadRemindersOn().then(setRemindersOn);
  }, []);

  // The Reminders switch. Turning it on asks first (the pop-up), every
  // time; turning it off cancels every reminder straight away.
  async function toggleReminders(on: boolean) {
    setReminderMessage(null);
    if (on) {
      setIsAskingReminders(true);
    } else {
      setRemindersOn(false);
      await turnRemindersOff();
    }
  }

  // "Allow" on the pop-up: ask the phone for permission, then schedule.
  // The switch stays off if permission isn't given.
  async function allowReminders() {
    setIsAskingReminders(false);
    setRemindersOn(true);
    const result = await turnRemindersOn();
    setRemindersOn(result.on);
    setReminderMessage(result.message);
  }

  // "Yes" on the pop-up: wipe everything.
  async function confirmDeleteAll() {
    setIsConfirming(false);
    setIsDeleting(true);
    await deleteAllData();
    setIsDeleting(false);
    setIsDeleted(true);
  }

  let deleteHint = "Hold to delete";
  if (isDeleting) deleteHint = "Deleting…";
  else if (isDeleted) deleteHint = "All data deleted";

  return (
    // No header above, so pad the top; the tab bar handles the bottom.
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <Text style={styles.title}>Settings</Text>

      <View style={styles.list}>
        {/* Opens the Contact screen, like tapping an equipment card. */}
        <Pressable
          onPress={() => router.push("/contact")}
          accessibilityRole="button"
          accessibilityLabel="Contact"
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Text style={styles.rowTitle}>Contact</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        {/* Reminders: "Off"/"On", then a switch that's green when on. */}
        <View>
          <View style={styles.row}>
            <Text style={styles.rowTitle}>Reminders</Text>
            <Text style={[styles.value, remindersOn && styles.valueOn]}>
              {remindersOn ? "On" : "Off"}
            </Text>
            <Switch
              value={remindersOn}
              onValueChange={toggleReminders}
              trackColor={{ false: "#3A3A3A", true: GREEN }}
              thumbColor="#F5F5F5"
              accessibilityLabel="Reminders"
              style={styles.switch}
            />
          </View>
          {reminderMessage !== null && (
            <Text style={styles.reminderMessage}>{reminderMessage}</Text>
          )}
        </View>

        <View style={styles.row}>
          <Text style={styles.rowTitle}>{ABOUT.label}</Text>
          <Text style={styles.value}>{ABOUT.value}</Text>
        </View>

        {/* Press and hold (not a tap), so it can't be set off by accident. */}
        <Pressable
          onLongPress={() => setIsConfirming(true)}
          delayLongPress={600}
          disabled={isDeleting}
          accessibilityRole="button"
          accessibilityLabel="Delete all data"
          accessibilityHint="Press and hold to delete all equipment, tasks, history and photos"
          // Screen readers can't long-press reliably; double-tap opens it.
          accessibilityActions={[{ name: "activate" }]}
          onAccessibilityAction={() => setIsConfirming(true)}
          style={({ pressed }) => [
            styles.deleteButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.deleteTitle}>Delete all</Text>
          <Text style={styles.deleteHint}>{deleteHint}</Text>
        </Pressable>
      </View>

      {isAskingReminders && (
        <ConfirmDialog
          title="Allow reminders?"
          message="CMMS will ask your phone for permission to send notifications, then remind you to check your daily, weekly, monthly and yearly tasks."
          confirmLabel="Allow"
          cancelLabel="Not now"
          tone="positive"
          onConfirm={allowReminders}
          onCancel={() => setIsAskingReminders(false)}
        />
      )}

      {isConfirming && (
        <ConfirmDialog
          title="Delete all data?"
          message="This removes every piece of equipment, all tasks, the maintenance history and photos. It can't be undone."
          confirmLabel="Yes"
          cancelLabel="No"
          onConfirm={confirmDeleteAll}
          onCancel={() => setIsConfirming(false)}
        />
      )}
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
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  rowTitle: {
    flex: 1,
    marginRight: 12,
    fontSize: 17,
    color: "#F5F5F5",
  },
  value: {
    fontSize: 15,
    color: "#A3A3A3",
  },
  chevron: {
    fontSize: 22,
    color: "#A3A3A3",
  },
  valueOn: {
    color: GREEN,
  },
  switch: {
    marginLeft: 12,
  },
  reminderMessage: {
    marginTop: 6,
    paddingHorizontal: 16,
    fontSize: 13,
    color: "#A3A3A3",
  },
  // A third of the width, centred, with the hint under the label.
  deleteButton: {
    width: "33%",
    alignSelf: "center",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: RED,
  },
  deleteTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: RED,
    textAlign: "center",
  },
  deleteHint: {
    marginTop: 2,
    fontSize: 12,
    color: "#A3A3A3",
    textAlign: "center",
  },
  pressed: {
    opacity: 0.6,
  },
});
