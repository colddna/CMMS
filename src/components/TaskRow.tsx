import {
  Pressable,
  StyleSheet,
  Text,
  type AccessibilityActionEvent,
} from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

// How far (in pixels) a task must be swiped, either way, to ask to delete.
const SWIPE_THRESHOLD = 120;

type TaskRowProps = {
  name: string;
  // When it's needed ("Weekly", a date…), or "" if not set.
  when: string;
  index: number;
  // Called on a long press; the screen asks "Mark as done?" first.
  onRequestDone: (index: number) => void;
  // Called after a long enough swipe; the screen asks "Delete?" first.
  onRequestDelete: (index: number) => void;
};

// One maintenance task card. Press and hold it to mark it done; swipe
// it left or right to delete it.
export default function TaskRow({
  name,
  when,
  index,
  onRequestDone,
  onRequestDelete,
}: TaskRowProps) {
  const translateX = useSharedValue(0);
  // True once a swipe has started, so a slow swipe doesn't also count
  // as a long press.
  const panned = useSharedValue(false);

  const swipe = usePanGesture({
    // Start after 10px sideways; give up if the finger moves up or down
    // first, so the screen still scrolls.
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
        scheduleOnRN(onRequestDelete, index);
      }
      // Slide back into place either way; the pop-up decides.
      translateX.set(withSpring(0));
    },
  });

  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  function handleLongPress() {
    if (panned.get()) return;
    onRequestDone(index);
  }

  // Screen readers can't swipe or long-press reliably: double-tap marks
  // it done, and there's a Delete action.
  function handleAccessibilityAction(event: AccessibilityActionEvent) {
    const action = event.nativeEvent.actionName;
    if (action === "activate") onRequestDone(index);
    if (action === "delete") onRequestDelete(index);
  }

  return (
    <GestureDetector gesture={swipe}>
      <Animated.View style={slideStyle}>
        <Pressable
          onLongPress={handleLongPress}
          delayLongPress={600}
          accessibilityRole="button"
          accessibilityLabel={when ? `${name}, ${when}` : name}
          accessibilityHint="Press and hold to mark as done. Swipe left or right to delete"
          accessibilityActions={[
            { name: "activate", label: "Mark as done" },
            { name: "delete", label: "Delete" },
          ]}
          onAccessibilityAction={handleAccessibilityAction}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        >
          <Text style={styles.name}>{name}</Text>
          {when !== "" && <Text style={styles.when}>{when}</Text>}
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  name: {
    fontSize: 16,
    color: "#F5F5F5",
  },
  when: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: "600",
    color: "#FCBA28",
  },
  pressed: {
    opacity: 0.6,
  },
});
