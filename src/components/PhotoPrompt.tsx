import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { choosePhoto, takePhoto, type PhotoResult } from "@/lib/photos";

const AMBER = "#FCBA28";

type PhotoPromptProps = {
  equipmentName: string;
  // Called with the new picture's address once one is chosen.
  onPhoto: (uri: string) => void;
  onClose: () => void;
};

// "Add a photo?" pop-up: take a picture, choose one from the gallery,
// or skip for now.
export default function PhotoPrompt({
  equipmentName,
  onPhoto,
  onClose,
}: PhotoPromptProps) {
  const [message, setMessage] = useState("");

  async function handle(request: () => Promise<PhotoResult>) {
    setMessage("");
    const result = await request();
    if (result === null) return; // backed out; leave the pop-up open
    if ("error" in result) {
      setMessage(result.error);
      return;
    }
    onPhoto(result.uri);
    onClose();
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={styles.dialog}
          accessibilityViewIsModal
          accessibilityLiveRegion="polite"
        >
          <Text style={styles.title}>Add a photo?</Text>
          <Text style={styles.message}>
            Take a picture of {equipmentName} or choose one from your gallery.
          </Text>

          {message !== "" && <Text style={styles.error}>{message}</Text>}

          <Pressable
            onPress={() => handle(takePhoto)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.primaryText}>Take photo</Text>
          </Pressable>
          <Pressable
            onPress={() => handle(choosePhoto)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.secondaryText}>Choose from gallery</Text>
          </Pressable>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.skipButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.skipText}>Not now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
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
  message: {
    marginTop: 8,
    marginBottom: 16,
    fontSize: 15,
    lineHeight: 21,
    color: "#D4D4D4",
  },
  error: {
    marginBottom: 12,
    fontSize: 14,
    lineHeight: 20,
    color: "#F87171",
  },
  primaryButton: {
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: AMBER,
  },
  primaryText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#121212",
  },
  secondaryButton: {
    alignItems: "center",
    marginTop: 10,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: AMBER,
  },
  secondaryText: {
    fontSize: 16,
    fontWeight: "600",
    color: AMBER,
  },
  skipButton: {
    alignItems: "center",
    marginTop: 10,
    paddingVertical: 10,
  },
  skipText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#A3A3A3",
  },
  pressed: {
    opacity: 0.6,
  },
});
