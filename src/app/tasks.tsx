import { Redirect, router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";

import BackToSettings from "@/components/BackToSettings";
import OutlineButton from "@/components/OutlineButton";
import { clearToken, describeError, getToken } from "@/lib/api";
import { fetchServerTasks, type ServerTask } from "@/lib/serverTasks";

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
    <FlatList
      data={tasks}
      keyExtractor={(item) => item._id}
      renderItem={({ item }) => <TaskCard task={item} />}
      ItemSeparatorComponent={CardGap}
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

function TaskCard({ task }: { task: ServerTask }) {
  const due = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : null;
  const details = [`${task.priority} priority`, due && `due ${due}`]
    .filter(Boolean)
    .join(" · ");

  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={`${task.title}. ${task.done ? "Done" : "Not done"}. ${details}`}
    >
      <View style={styles.cardHeader}>
        <Text style={[styles.taskTitle, task.done && styles.taskDone]}>
          {task.title}
        </Text>
        {task.done && <Text style={styles.doneBadge}>Done</Text>}
      </View>
      <Text style={styles.details}>{details}</Text>
    </View>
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
  details: {
    marginTop: 4,
    fontSize: 14,
    color: "#A3A3A3",
  },
});
