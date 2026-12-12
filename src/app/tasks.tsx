import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  fetchServerTasks,
  logIn,
  NotLoggedInError,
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
};

// Where the fetch is up to. "ready" with no tasks is the empty state.
type Status = "loading" | "error" | "ready";

// Opened from the Server tasks card on the Settings page. The server's
// GET /tasks needs a login, so this shows a login form first, then
// fetches the tasks and shows loading, error or the list.
export default function TasksScreen() {
  // Kept in memory only: leaving the screen means logging in again.
  const [token, setToken] = useState<string | null>(null);
  // Why the login form came back (e.g. the token expired), if it did.
  const [notice, setNotice] = useState<string | null>(null);

  function logOut(message: string | null) {
    setToken(null);
    setNotice(message);
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={HEADER_OPTIONS} />
      {token === null ? (
        <LoginForm notice={notice} onLoggedIn={setToken} />
      ) : (
        <TaskList token={token} onLoggedOut={logOut} />
      )}
    </View>
  );
}

type TaskListProps = {
  token: string;
  onLoggedOut: (message: string | null) => void;
};

function TaskList({ token, onLoggedOut }: TaskListProps) {
  const [status, setStatus] = useState<Status>("loading");
  const [tasks, setTasks] = useState<ServerTask[]>([]);
  const [errorText, setErrorText] = useState("");
  // Bumped by Reload, which runs the fetch again.
  const [attempt, setAttempt] = useState(0);

  // Fetch when the list first shows (right after logging in) and on Reload.
  useEffect(() => {
    // Ignore an answer that arrives after leaving the screen.
    let isCurrent = true;
    fetchServerTasks(token)
      .then((list) => {
        if (!isCurrent) return;
        setTasks(list);
        setStatus("ready");
      })
      .catch((error) => {
        if (!isCurrent) return;
        if (error instanceof NotLoggedInError) {
          onLoggedOut("Your login has run out. Please log in again.");
          return;
        }
        console.warn("Couldn't load server tasks:", error);
        setErrorText(
          error instanceof Error && error.name !== "AbortError"
            ? error.message
            : "The server took too long to answer.",
        );
        setStatus("error");
      });
    return () => {
      isCurrent = false;
    };
  }, [token, attempt, onLoggedOut]);

  function reload() {
    setStatus("loading");
    setAttempt((n) => n + 1);
  }

  if (status === "loading") {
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

  if (status === "error") {
    return (
      <View style={styles.centre} accessibilityRole="alert">
        <Text style={styles.errorTitle}>Can&apos;t load tasks</Text>
        <Text style={styles.message}>{errorText}</Text>
        <Text style={styles.message}>
          Is the server running on port 4000?
        </Text>
        <OutlineButton label="Reload" onPress={reload} />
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
          <OutlineButton label="Reload" onPress={reload} />
        </View>
      }
      ListFooterComponent={
        <View style={styles.footer}>
          {tasks.length > 0 && (
            <OutlineButton label="Reload" onPress={reload} />
          )}
          <OutlineButton label="Log out" onPress={() => onLoggedOut(null)} />
        </View>
      }
      contentContainerStyle={[
        styles.listContent,
        tasks.length === 0 && styles.listEmpty,
      ]}
    />
  );
}

function TaskCard({ task }: { task: ServerTask }) {
  const due = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString()
    : null;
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

type LoginFormProps = {
  notice: string | null;
  onLoggedIn: (token: string) => void;
};

function LoginForm({ notice, onLoggedIn }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (isLoggingIn) return;
    setError(null);
    setIsLoggingIn(true);
    try {
      onLoggedIn(await logIn(email, password));
    } catch (err) {
      setError(
        err instanceof Error && err.name !== "AbortError"
          ? err.message
          : "The server took too long to answer.",
      );
      setIsLoggingIn(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.centre}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Text style={styles.emptyTitle}>Log in to the server</Text>
      <Text style={styles.message}>
        {notice ?? "Use an account from your first-server project."}
      </Text>

      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        placeholderTextColor="#6B6B6B"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        accessibilityLabel="Email"
        style={styles.input}
      />
      <TextInput
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        placeholderTextColor="#6B6B6B"
        secureTextEntry
        autoComplete="current-password"
        accessibilityLabel="Password"
        onSubmitEditing={submit}
        style={styles.input}
      />

      {error !== null && (
        <Text style={styles.formError} accessibilityRole="alert">
          {error}
        </Text>
      )}

      <OutlineButton
        label={isLoggingIn ? "Logging in…" : "Log in"}
        onPress={submit}
        disabled={isLoggingIn || !email.trim() || !password}
      />
    </KeyboardAvoidingView>
  );
}

type OutlineButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

function OutlineButton({ label, onPress, disabled }: OutlineButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        (pressed || disabled) && styles.pressed,
      ]}
    >
      <Text style={styles.buttonText}>{label}</Text>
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
  input: {
    alignSelf: "stretch",
    maxWidth: 400,
    width: "100%",
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    color: "#F5F5F5",
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  formError: {
    marginTop: 12,
    fontSize: 15,
    color: RED,
    textAlign: "center",
  },
  button: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AMBER,
    backgroundColor: "#1E1E1E",
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: AMBER,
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
  pressed: {
    opacity: 0.6,
  },
});
