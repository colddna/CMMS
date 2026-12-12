import { Pressable, StyleSheet, Text } from "react-native";

const AMBER = "#FCBA28";

type OutlineButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

// An amber-outlined button (Reload, Log in, Log out…). Dimmed while
// pressed or disabled.
export default function OutlineButton({
  label,
  onPress,
  disabled,
}: OutlineButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AMBER,
    backgroundColor: "#1E1E1E",
  },
  text: {
    fontSize: 16,
    fontWeight: "600",
    color: AMBER,
  },
  dimmed: {
    opacity: 0.6,
  },
});
