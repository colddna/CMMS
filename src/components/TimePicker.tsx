import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { formatTime, type ReminderTime } from "@/lib/reminders";

const AMBER = "#FCBA28";

const MINUTES = [0, 15, 30, 45];

type TimePickerProps = {
  title: string;
  // Which day it goes off, e.g. "Mondays", shown under the title.
  day: string;
  initial: ReminderTime;
  onSave: (time: ReminderTime) => void;
  onCancel: () => void;
};

// A pop-up for picking a reminder's time: hour 1–12 with up/down arrows,
// AM or PM, and minutes one at a time (with quarter-hour shortcuts).
export default function TimePicker({
  title,
  day,
  initial,
  onSave,
  onCancel,
}: TimePickerProps) {
  const [hour12, setHour12] = useState(initial.hour % 12 || 12);
  const [minute, setMinute] = useState(initial.minute);
  const [isPm, setIsPm] = useState(initial.hour >= 12);

  // 12 AM is midnight (0), 12 PM is noon (12).
  const time = { hour: (hour12 % 12) + (isPm ? 12 : 0), minute };

  // Up from 12 wraps round to 1, down from 1 to 12.
  function stepHour(by: number) {
    setHour12((h) => ((h - 1 + by + 12) % 12) + 1);
  }

  // Up from :59 wraps round to :00, down from :00 to :59.
  function stepMinute(by: number) {
    setMinute((m) => (m + by + 60) % 60);
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.day}>{day}</Text>

          <Text style={styles.preview} accessibilityLiveRegion="polite">
            {formatTime(time)}
          </Text>

          <View style={styles.hourRow}>
            <StepButton
              label="▼"
              a11y="Earlier hour"
              onPress={() => stepHour(-1)}
            />
            <Text style={styles.hour}>{hour12}</Text>
            <StepButton
              label="▲"
              a11y="Later hour"
              onPress={() => stepHour(1)}
            />

            <View style={styles.periods}>
              {(["AM", "PM"] as const).map((period) => {
                const selected = (period === "PM") === isPm;
                return (
                  <Pressable
                    key={period}
                    onPress={() => setIsPm(period === "PM")}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    style={({ pressed }) => [
                      styles.chip,
                      selected && styles.chipSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selected && styles.chipTextSelected,
                      ]}
                    >
                      {period}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* One minute at a time, so any minute can be picked. */}
          <View style={styles.minuteRow}>
            <StepButton
              label="▼"
              a11y="One minute earlier"
              onPress={() => stepMinute(-1)}
            />
            <Text style={styles.hour}>:{String(minute).padStart(2, "0")}</Text>
            <StepButton
              label="▲"
              a11y="One minute later"
              onPress={() => stepMinute(1)}
            />
          </View>

          {/* Shortcuts to the quarter hours. */}
          <Text style={styles.label}>Quick pick</Text>
          <View style={styles.minutes}>
            {MINUTES.map((m) => {
              const selected = m === minute;
              return (
                <Pressable
                  key={m}
                  onPress={() => setMinute(m)}
                  accessibilityRole="radio"
                  accessibilityLabel={`${m} minutes`}
                  accessibilityState={{ checked: selected }}
                  style={({ pressed }) => [
                    styles.chip,
                    selected && styles.chipSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    :{String(m).padStart(2, "0")}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.buttons}>
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => onSave(time)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.saveButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.saveText}>Save</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function StepButton({
  label,
  a11y,
  onPress,
}: {
  label: string;
  a11y: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}
    >
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  dialog: {
    width: "100%",
    maxWidth: 360,
    padding: 20,
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#F5F5F5",
  },
  day: {
    marginTop: 2,
    fontSize: 14,
    color: "#A3A3A3",
  },
  preview: {
    marginTop: 16,
    fontSize: 34,
    fontWeight: "700",
    color: AMBER,
    textAlign: "center",
  },
  hourRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    gap: 10,
  },
  hour: {
    width: 40,
    fontSize: 24,
    fontWeight: "700",
    color: "#F5F5F5",
    textAlign: "center",
  },
  stepButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  stepText: {
    fontSize: 16,
    color: "#F5F5F5",
  },
  minuteRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    gap: 10,
  },
  periods: {
    flexDirection: "row",
    marginLeft: 8,
    gap: 6,
  },
  label: {
    marginTop: 18,
    fontSize: 14,
    color: "#A3A3A3",
  },
  minutes: {
    flexDirection: "row",
    marginTop: 8,
    gap: 8,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  chipSelected: {
    backgroundColor: AMBER,
    borderColor: AMBER,
  },
  chipText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#D4D4D4",
  },
  chipTextSelected: {
    color: "#121212",
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 22,
  },
  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: "#525252",
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#D4D4D4",
  },
  saveButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 999,
    backgroundColor: AMBER,
  },
  saveText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#121212",
  },
  pressed: {
    opacity: 0.6,
  },
});
