import * as ImagePicker from "expo-image-picker";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import BackToSettings from "@/components/BackToSettings";
import OutlineButton from "@/components/OutlineButton";
import { describeError } from "@/lib/api";
import {
  checkImage,
  fetchServerTask,
  uploadTaskImage,
  type PickedImage,
  type ServerTask,
} from "@/lib/serverTasks";

const AMBER = "#FCBA28";
const RED = "#F87171";
const GREEN = "#22C55E";

const HEADER_OPTIONS = {
  title: "Task",
  headerStyle: { backgroundColor: "#121212" },
  headerTintColor: AMBER,
  headerTitleStyle: { color: "#F5F5F5" },
  headerBackVisible: false,
  headerLeft: () => <BackToSettings href="/tasks" label="Tasks" />,
};

// Where loading the task is up to.
type Status = "loading" | "error" | "ready";

// One server task, opened by tapping it in Server tasks. Shows its
// picture and lets the user choose an image file and upload it to the
// task (POST /tasks/:id/image), replacing any picture it had.
export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [status, setStatus] = useState<Status>("loading");
  const [task, setTask] = useState<ServerTask | null>(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);

  // The image chosen but not uploaded yet, and what's wrong with it.
  const [picked, setPicked] = useState<PickedImage | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    fetchServerTask(id)
      .then((result) => {
        if (!isCurrent) return;
        setTask(result);
        setStatus("ready");
      })
      .catch((error) => {
        if (!isCurrent) return;
        setLoadError(describeError(error));
        setStatus("error");
      });
    return () => {
      isCurrent = false;
    };
  }, [id, attempt]);

  // The file input: the browser's file picker on the web, the photo
  // library on a phone.
  async function chooseImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    const image: PickedImage = {
      uri: asset.uri,
      file: asset.file,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
      fileSize: asset.fileSize,
    };
    setPicked(image);
    setUploaded(false);
    setUploadError(checkImage(image));
  }

  // The submit control.
  async function upload() {
    if (picked === null || isUploading || checkImage(picked)) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      setTask(await uploadTaskImage(id, picked));
      setPicked(null);
      setUploaded(true);
    } catch (error) {
      setUploadError(describeError(error));
    }
    setIsUploading(false);
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={HEADER_OPTIONS} />

      {status === "loading" && (
        <View style={styles.centre}>
          <ActivityIndicator
            size="large"
            color={AMBER}
            accessibilityLabel="Loading task"
          />
        </View>
      )}

      {status === "error" && (
        <View style={styles.centre} accessibilityRole="alert">
          <Text style={styles.errorTitle}>Can&apos;t load this task</Text>
          <Text style={styles.message}>{loadError}</Text>
          <OutlineButton
            label="Reload"
            onPress={() => {
              setStatus("loading");
              setAttempt((n) => n + 1);
            }}
          />
        </View>
      )}

      {status === "ready" && task !== null && (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>{task.title}</Text>
          <Text style={styles.message}>
            {task.priority} priority{task.done ? " · Done" : ""}
          </Text>

          {/* The picture: the one being uploaded, else the saved one. */}
          <View style={styles.pictureFrame}>
            {picked !== null ? (
              <Image
                source={{ uri: picked.uri }}
                style={styles.image}
                accessibilityLabel="Chosen image, not uploaded yet"
              />
            ) : task.imageUrl ? (
              <Image
                source={{ uri: task.imageUrl }}
                style={styles.image}
                accessibilityLabel={`Picture for ${task.title}`}
              />
            ) : (
              <View style={[styles.image, styles.noImage]}>
                <Text style={styles.message}>No picture yet</Text>
              </View>
            )}

            {/* While uploading: a spinner over the picture, which is
                darkened so the spinner stands out. */}
            {isUploading && (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator
                  size="large"
                  color={AMBER}
                  accessibilityLabel="Uploading image"
                />
                <Text style={styles.uploadingText}>Uploading…</Text>
              </View>
            )}
          </View>

          {picked !== null && (
            <Text style={styles.fileName} numberOfLines={1}>
              {picked.fileName ?? "Chosen image"}
            </Text>
          )}

          <View style={styles.buttons}>
            <OutlineButton
              label={
                picked || task.imageUrl ? "Choose another" : "Choose image"
              }
              onPress={chooseImage}
              disabled={isUploading}
            />
            <OutlineButton
              label={isUploading ? "Uploading…" : "Upload"}
              onPress={upload}
              // A failed upload can be tried again; a file the server
              // won't accept can't.
              disabled={
                picked === null || isUploading || checkImage(picked) !== null
              }
            />
          </View>

          <Text style={styles.hint}>JPEG, PNG, WebP or GIF, up to 5 MB.</Text>

          {uploadError !== null && (
            <Text style={styles.error} accessibilityRole="alert">
              {uploadError}
            </Text>
          )}
          {uploaded && (
            <Text style={styles.success} accessibilityRole="alert">
              Image uploaded.
            </Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  centre: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  content: {
    alignItems: "center",
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#F5F5F5",
    textAlign: "center",
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: RED,
    textAlign: "center",
  },
  message: {
    marginTop: 6,
    fontSize: 15,
    color: "#A3A3A3",
    textAlign: "center",
  },
  // Holds the picture, so the uploading spinner can sit on top of it.
  pictureFrame: {
    width: "100%",
    maxWidth: 360,
    marginTop: 20,
  },
  image: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 16,
    backgroundColor: "#1E1E1E",
  },
  uploadingOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },
  uploadingText: {
    marginTop: 10,
    fontSize: 15,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  noImage: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#2C2C2C",
    borderStyle: "dashed",
  },
  fileName: {
    marginTop: 8,
    maxWidth: 360,
    fontSize: 14,
    color: "#A3A3A3",
  },
  buttons: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 12,
  },
  hint: {
    marginTop: 12,
    fontSize: 13,
    color: "#8A8A8A",
  },
  error: {
    marginTop: 12,
    fontSize: 15,
    color: RED,
    textAlign: "center",
  },
  success: {
    marginTop: 12,
    fontSize: 15,
    color: GREEN,
    textAlign: "center",
  },
});
