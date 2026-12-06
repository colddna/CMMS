import {
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
} from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import type { HistoryEntry } from "@/lib/history";

// How far (in pixels) a card must be swiped, either way, to ask to delete.
const SWIPE_THRESHOLD = 120;

type HistoryRowProps = {
  entry: HistoryEntry;
  // Called after a long enough swipe; the screen asks "Delete?" first.
  onRequestDelete: (id: string) => void;
};

// One Maintenance History card. Swipe it left or right to delete it.
export default function HistoryRow({
  entry,
  onRequestDelete,
}: HistoryRowProps) {
  const translateX = useSharedValue(0);

  const swipe = usePanGesture({
    // Start after 10px sideways; give up if the finger moves up or down
    // first, so the list still scrolls.
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],
    onUpdate: (event) => {
      "worklet";
      translateX.set(event.translationX);
    },
    onDeactivate: (event) => {
      "worklet";
      if (!event.canceled && Math.abs(event.translationX) > SWIPE_THRESHOLD) {
        scheduleOnRN(onRequestDelete, entry.id);
      }
      // Slide back into place either way; the pop-up decides.
      translateX.set(withSpring(0));
    },
  });

  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  // Screen readers can't swipe, so offer a Delete action instead.
  function handleAccessibilityAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === "delete") onRequestDelete(entry.id);
  }

  return (
    <GestureDetector gesture={swipe}>
      <Animated.View
        style={[styles.row, slideStyle]}
        accessible
        accessibilityLabel={[
          entry.equipment,
          entry.task,
          entry.status,
          entry.when,
        ]
          .filter(Boolean)
          .join(", ")}
        accessibilityHint="Swipe left or right to delete"
        accessibilityActions={[{ name: "delete", label: "Delete" }]}
        onAccessibilityAction={handleAccessibilityAction}
      >
        <View style={styles.rowText}>
          <Text style={styles.rowTitle}>{entry.equipment}</Text>
          {entry.task !== undefined && (
            <Text style={styles.task}>{entry.task}</Text>
          )}
          <Text style={styles.when}>{entry.when}</Text>
        </View>
        <Text style={styles.status}>{entry.status}</Text>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  rowText: {
    flex: 1,
    marginRight: 12,
  },
  rowTitle: {
    fontSize: 17,
    color: "#F5F5F5",
  },
  task: {
    marginTop: 2,
    fontSize: 15,
    color: "#D4D4D4",
  },
  when: {
    marginTop: 2,
    fontSize: 14,
    color: "#A3A3A3",
  },
  status: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    fontSize: 14,
    fontWeight: "600",
    color: "#4ADE80",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#4ADE80",
    overflow: "hidden",
  },
});
