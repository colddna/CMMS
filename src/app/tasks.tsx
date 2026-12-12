import { Redirect, router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  type AccessibilityActionEvent,
  Text,
  View,
} from "react-native";

import BackToSettings from "@/components/BackToSettings";
import ConfirmDialog from "@/components/ConfirmDialog";
import OutlineButton from "@/components/OutlineButton";
import { clearToken, describeError, getToken } from "@/lib/api";
import {
  deleteServerTask,
  fetchServerTasks,
  type ServerTask,
} from "@/lib/serverTasks";

const AMBER = "#FCBA28";
const RED = "#F87171";
const GREEN = "#22C55E";

const HEADER_OPTIONS = {
  title: "Server tasks",
  headerStyle: { backgroundColor: "#121212" },
  headerTintColor: AMBER,
  headerTitleStyle: { color: "#F5F5F5" },
  // Our own back button, in place of the default one.
  headerBackVisible: false,
  headerLeft: () => <BackToSettings />,
};

// Where the fetch is up to. "ready" with no tasks is the empty state.
type Status = "loading" | "error" | "ready";

// Opened from the Server tasks card on the Settings page. With no saved
// login it goes to the login page; otherwise it fetches the tasks and
// shows loading, error or the list.
export default function TasksScreen() {
  // undefined while the saved token is being read.
  const [token, setToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    getToken().then(setToken);
  }, []);

  return (
    <View style={styles.container}>
      <Stack.Screen options={HEADER_OPTIONS} />
      {token === undefined && <Loading />}
      {token === null && <Redirect href="/login" />}
      {token && <TaskList />}
    </View>
  );
}

function TaskList() {
  const [status, setStatus] = useState<Status>("loading");
  const [tasks, setTasks] = useState<ServerTask[]>([]);
  const [errorText, setErrorText] = useState("");
  // Bumped by Reload, which runs the fetch again.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Ignore an answer that arrives after leaving the screen (including
    // apiFetch sending the app to the login page on a 401).
    let isCurrent = true;
    fetchServerTasks()
      .then((list) => {
        if (!isCurrent) return;
        setTasks(list);
        setStatus("ready");
      })
      .catch((error) => {
        if (!isCurrent) return;
        console.warn("Couldn't load server tasks:", error);
        setErrorText(describeError(error));
        setStatus("error");
      });
    return () => {
      isCurrent = false;
    };
  }, [attempt]);

  function reload() {
    setStatus("loading");
    setAttempt((n) => n + 1);
  }

  async function logOut() {
    await clearToken();
    router.replace("/login");
  }

  // The task whose "Delete this task?" pop-up is open, or null.
  const [pendingDelete, setPendingDelete] = useState<ServerTask | null>(null);
  // The task being deleted on the server right now (shown dimmed).
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // "Yes" on the pop-up. The card stays until the server says it's
  // deleted, so a failed delete never makes a task look gone.
  async function confirmDelete() {
    const task = pendingDelete;
    setPendingDelete(null);
    if (task === null || deletingId !== null) return;
    setDeleteError(null);
    setDeletingId(task._id);
    try {
      await deleteServerTask(task._id);
      setTasks((list) => list.filter((t) => t._id !== task._id));
    } catch (error) {
      setDeleteError(
        `Couldn't delete "${task.title}": ${describeError(error)}`,
      );
    }
    setDeletingId(null);
  }

  if (status === "loading") return <Loading />;

  if (status === "error") {
    return (
      <View style={styles.centre} accessibilityRole="alert">
        <Text style={styles.errorTitle}>Can&apos;t load tasks</Text>
        <Text style={styles.message}>{errorText}</Text>
        <Text style={styles.message}>Is the server running on port 4000?</Text>
        <OutlineButton label="Reload" onPress={reload} />
        <OutlineButton label="Log out" onPress={logOut} />
      </View>
    );
  }

  return (
    <>
      <FlatList
        data={tasks}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            isDeleting={item._id === deletingId}
            onRequestDelete={() => setPendingDelete(item)}
          />
        )}
        ItemSeparatorComponent={CardGap}
        ListHeaderComponent={
          tasks.length > 0 ? (
            <View style={styles.header}>
              <Text style={styles.hint}>
                Tap a task to add a picture. Press and hold to delete it.
              </Text>
              {deleteError !== null && (
                <Text style={styles.deleteError} accessibilityRole="alert">
                  {deleteError}
                </Text>
              )}
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <View style={styles.centre}>
            <Text style={styles.emptyTitle}>No tasks yet</Text>
            <Text style={styles.message}>
              Tasks you add on the server will show here.
            </Text>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <OutlineButton label="Reload" onPress={reload} />
            <OutlineButton label="Log out" onPress={logOut} />
          </View>
        }
        contentContainerStyle={[
          styles.listContent,
          tasks.length === 0 && styles.listEmpty,
        ]}
      />
      {pendingDelete !== null && (
        <ConfirmDialog
          title="Delete this task?"
          message={`"${pendingDelete.title}" will be deleted from the server. This can't be undone.`}
          confirmLabel="Yes"
          cancelLabel="No"
          onConfirm={confirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </>
  );
}

function Loading() {
  return (
    <View style={styles.centre}>
      <ActivityIndicator
        size="large"
        color={AMBER}
        accessibilityLabel="Loading tasks"
      />
      <Text style={styles.message}>Loading tasks…</Text>
    </View>
  );
}

type TaskCardProps = {
  task: ServerTask;
  // Being deleted on the server: dimmed, and can't be pressed again.
  isDeleting: boolean;
  // Called on a long press; the list asks "Delete this task?" first.
  onRequestDelete: () => void;
};

// One task. Tap it to open it (and add a picture); press and hold it
// to delete it.
function TaskCard({ task, isDeleting, onRequestDelete }: TaskCardProps) {
  const due = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : null;
  const details = [
    `${task.priority} priority`,
    due && `due ${due}`,
    task.imageUrl && "has picture",
  ]
    .filter(Boolean)
    .join(" · ");

  function open() {
    router.push({ pathname: "/task/[id]", params: { id: task._id } });
  }

  // Screen readers can't long-press reliably, so there's a Delete action
  // (double-tap opens it, like a tap).
  function handleAccessibilityAction(event: AccessibilityActionEvent) {
    const action = event.nativeEvent.actionName;
    if (action === "activate") open();
    if (action === "delete") onRequestDelete();
  }

  return (
    <Pressable
      onPress={open}
      onLongPress={onRequestDelete}
      delayLongPress={600}
      disabled={isDeleting}
      accessibilityRole="button"
      accessibilityLabel={`${task.title}. ${task.done ? "Done" : "Not done"}. ${details}`}
      accessibilityHint="Opens the task. Press and hold to delete"
      accessibilityActions={[
        { name: "activate", label: "Open" },
        { name: "delete", label: "Delete" },
      ]}
      onAccessibilityAction={handleAccessibilityAction}
      accessibilityState={{ busy: isDeleting, disabled: isDeleting }}
      style={({ pressed }) => [
        styles.card,
        (pressed || isDeleting) && styles.pressed,
      ]}
    >
      <View style={styles.cardHeader}>
        <Text style={[styles.taskTitle, task.done && styles.taskDone]}>
          {task.title}
        </Text>
        {isDeleting && <Text style={styles.deleting}>Deleting…</Text>}
        {!isDeleting && task.done && <Text style={styles.doneBadge}>Done</Text>}
      </View>
      <Text style={styles.details}>{details}</Text>
    </Pressable>
  );
}

function CardGap() {
  return <View style={styles.gap} />;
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
  errorTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: RED,
    textAlign: "center",
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#F5F5F5",
    textAlign: "center",
  },
  message: {
    marginTop: 8,
    fontSize: 15,
    color: "#A3A3A3",
    textAlign: "center",
  },
  listContent: {
    padding: 20,
  },
  listEmpty: {
    flexGrow: 1,
  },
  footer: {
    alignItems: "center",
    paddingBottom: 12,
  },
  gap: {
    height: 12,
  },
  card: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  taskTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  taskDone: {
    color: "#8A8A8A",
    textDecorationLine: "line-through",
  },
  doneBadge: {
    fontSize: 13,
    fontWeight: "700",
    color: GREEN,
  },
  header: {
    marginBottom: 12,
  },
  hint: {
    fontSize: 14,
    color: "#8A8A8A",
  },
  deleteError: {
    marginTop: 8,
    fontSize: 15,
    color: RED,
  },
  deleting: {
    fontSize: 13,
    fontWeight: "700",
    color: "#A3A3A3",
  },
  pressed: {
    opacity: 0.6,
  },
  details: {
    marginTop: 4,
    fontSize: 14,
    color: "#A3A3A3",
  },
});
