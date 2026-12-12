import { router, Stack, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
} from "react-native";

import BackToSettings from "@/components/BackToSettings";
import OutlineButton from "@/components/OutlineButton";
import { describeError } from "@/lib/api";
import { checkSignUp, logIn, MIN_PASSWORD, signUp } from "@/lib/serverTasks";

const AMBER = "#FCBA28";
const RED = "#F87171";

const HEADER_OPTIONS = {
  title: "Log in",
  headerStyle: { backgroundColor: "#121212" },
  headerTintColor: AMBER,
  headerTitleStyle: { color: "#F5F5F5" },
  // Our own back button, in place of the default one.
  headerBackVisible: false,
  headerLeft: () => <BackToSettings />,
};

// Log in (or sign up) to the first-server API. The Server tasks screen
// sends people here when there's no saved token, and apiFetch does when
// a token stops working (?expired=1). Logging in saves the token and
// goes to the tasks; signing up comes back here with the email filled
// in, since the server's signup doesn't return a token.
export default function LoginScreen() {
  const { expired } = useLocalSearchParams<{ expired?: string }>();
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // "Account created…", shown on the login form after signing up.
  const [created, setCreated] = useState<string | null>(null);
  // Set straight away (state waits for the next render), so pressing
  // Enter twice quickly can't send two requests.
  const sendingRef = useRef(false);

  const canSubmit = !isSending && email.trim() !== "" && password !== "";

  async function submit() {
    if (!canSubmit || sendingRef.current) return;
    if (isSigningUp) {
      const problem = checkSignUp(name, email, password);
      if (problem) {
        setError(problem);
        return;
      }
    }
    sendingRef.current = true;
    setError(null);
    setIsSending(true);
    try {
      if (isSigningUp) {
        await signUp(name, email, password);
        // On to the login form: keep the email, clear the password.
        setIsSigningUp(false);
        setPassword("");
        setCreated("Account created. Log in with your new password.");
      } else {
        await logIn(email, password);
        router.replace("/tasks");
        return; // leaving this page
      }
    } catch (err) {
      setError(describeError(err));
    }
    sendingRef.current = false;
    setIsSending(false);
  }

  // Switches between Log in and Sign up, keeping what's been typed.
  function switchMode() {
    setIsSigningUp(!isSigningUp);
    setError(null);
    setCreated(null);
  }

  let message = "Use an account from your first-server project.";
  if (expired) message = "Your login has run out. Please log in again.";
  if (created) message = created;
  if (isSigningUp) {
    message = "Your tasks will be saved on the server under this account.";
  }

  let buttonLabel = isSigningUp ? "Sign up" : "Log in";
  if (isSending) buttonLabel = isSigningUp ? "Signing up…" : "Logging in…";

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Stack.Screen
        options={{
          ...HEADER_OPTIONS,
          title: isSigningUp ? "Sign up" : "Log in",
        }}
      />

      <Text style={styles.title}>
        {isSigningUp ? "Create an account" : "Log in to the server"}
      </Text>
      <Text style={styles.message}>{message}</Text>

      {isSigningUp && (
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Name"
          placeholderTextColor="#6B6B6B"
          autoComplete="name"
          accessibilityLabel="Name"
          style={styles.input}
        />
      )}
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
        placeholder={
          isSigningUp
            ? `Password (at least ${MIN_PASSWORD} characters)`
            : "Password"
        }
        placeholderTextColor="#6B6B6B"
        secureTextEntry
        autoComplete={isSigningUp ? "new-password" : "current-password"}
        accessibilityLabel="Password"
        onSubmitEditing={submit}
        style={styles.input}
      />

      {error !== null && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}

      <OutlineButton
        label={buttonLabel}
        onPress={submit}
        disabled={!canSubmit}
      />

      <Pressable
        onPress={switchMode}
        disabled={isSending}
        accessibilityRole="button"
        style={({ pressed }) => [styles.switchMode, pressed && styles.pressed]}
      >
        <Text style={styles.switchModeText}>
          {isSigningUp
            ? "Already have an account? Log in"
            : "New here? Sign up"}
        </Text>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#121212",
  },
  title: {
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
  error: {
    marginTop: 12,
    fontSize: 15,
    color: RED,
    textAlign: "center",
  },
  switchMode: {
    marginTop: 16,
    padding: 8,
  },
  switchModeText: {
    fontSize: 15,
    color: AMBER,
    textDecorationLine: "underline",
  },
  pressed: {
    opacity: 0.6,
  },
});
