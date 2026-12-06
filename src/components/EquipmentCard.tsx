import {
  Image,
  Pressable,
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

import type { Equipment } from "@/data/equipment";
import { countDue } from "@/lib/due";

// How far (in pixels) a card must be swiped, either way, to ask to delete.
const SWIPE_THRESHOLD = 120;

// Placeholder picture for every card until each has its own icon.
const PLACEHOLDER_IMAGE = require("@/assets/images/icon.png");

// "1 maintenance task" / "4 maintenance tasks"
function taskCountLabel(count: number) {
  return `${count} maintenance ${count === 1 ? "task" : "tasks"}`;
}

// "1 task due" / "3 tasks due"
function tasksDueLabel(count: number) {
  return `${count} ${count === 1 ? "task" : "tasks"} due`;
}

type EquipmentCardProps = {
  item: Equipment;
  onOpen: (id: string) => void;
  // Called after a long enough swipe; the screen asks "Remove?" first.
  onRequestDelete: (id: string) => void;
};

// One equipment card on the home screen. Tap it (or >) to open it;
// swipe it left or right to delete it.
export default function EquipmentCard({
  item,
  onOpen,
  onRequestDelete,
}: EquipmentCardProps) {
  const translateX = useSharedValue(0);
  // True once a swipe has started, so letting go doesn't also count as
  // a tap and open the item.
  const panned = useSharedValue(false);

  const swipe = usePanGesture({
    // Start after 10px sideways; give up if the finger moves up or down
    // first, so the list still scrolls.
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],
    onBegin: () => {
      "worklet";
      panned.set(false);
    },
    onActivate: () => {
      "worklet";
      panned.set(true);
    },
    onUpdate: (event) => {
      "worklet";
      translateX.set(event.translationX);
    },
    onDeactivate: (event) => {
      "worklet";
      if (!event.canceled && Math.abs(event.translationX) > SWIPE_THRESHOLD) {
        scheduleOnRN(onRequestDelete, item.id);
      }
      // Slide back into place either way; the pop-up decides.
      translateX.set(withSpring(0));
    },
  });

  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  function open() {
    if (panned.get()) return;
    onOpen(item.id);
  }

  // Screen readers can't swipe, so offer a Delete action instead.
  function handleAccessibilityAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === "delete") onRequestDelete(item.id);
  }

  const taskCount = taskCountLabel(item.tasks.length);
  // Due = its Daily / Weekly / Monthly / Yearly time has come round
  // (see src/lib/due.ts).
  const tasksDue = tasksDueLabel(countDue(item.tasks));

  return (
    <GestureDetector gesture={swipe}>
      {/* The card is a plain (animated) View: its Pressable and the >
          button sit side by side (a button can't go inside a button). */}
      <Animated.View style={[styles.card, slideStyle]}>
        <Pressable
          onPress={open}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}. ${taskCount}. ${tasksDue}`}
          accessibilityHint="Swipe left or right to delete"
          accessibilityActions={[{ name: "delete", label: "Delete" }]}
          onAccessibilityAction={handleAccessibilityAction}
          style={({ pressed }) => [styles.cardMain, pressed && styles.pressed]}
        >
          <Image
            source={item.photoUri ? { uri: item.photoUri } : PLACEHOLDER_IMAGE}
            style={styles.cardImage}
            accessibilityIgnoresInvertColors
          />
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.taskCount}>{taskCount}</Text>
            <Text style={styles.tasksDue}>{tasksDue}</Text>
          </View>
        </Pressable>
        <Pressable
          onPress={open}
          accessibilityRole="button"
          accessibilityLabel={`Open ${item.title}`}
          hitSlop={8}
          style={({ pressed }) => [
            styles.chevronButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.chevron}>&gt;</Text>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  cardMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  cardImage: {
    width: 96,
    height: 96,
    borderRadius: 20,
  },
  cardText: {
    flex: 1,
    marginHorizontal: 14,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  taskCount: {
    marginTop: 2,
    fontSize: 14,
    color: "#A3A3A3",
  },
  tasksDue: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "600",
    color: "#FCBA28",
  },
  chevronButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  chevron: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FCBA28",
  },
  pressed: {
    opacity: 0.6,
  },
});
