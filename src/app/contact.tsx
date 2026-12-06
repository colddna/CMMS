import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { fetchContacts, type Contact } from "@/lib/contacts";

const AMBER = "#FCBA28";
const RED = "#F87171";

// Header bar for this screen: dark, with an amber back arrow (the same
// as the equipment detail screen).
const HEADER_OPTIONS = {
  title: "Contact",
  headerStyle: { backgroundColor: "#121212" },
  headerTintColor: AMBER,
  headerTitleStyle: { color: "#F5F5F5" },
};

// Where the fetch is up to. "ready" with no contacts is the empty state.
type Status = "loading" | "error" | "ready";

// Opened from the Contact card on the Settings page. Fetches the service
// contacts from the CMMS website and shows one of four states:
// loading (spinner), error (Can't be reached + Reload), empty (no
// contacts in the list) or data (the list).
export default function ContactScreen() {
  const [status, setStatus] = useState<Status>("loading");
  const [contacts, setContacts] = useState<Contact[]>([]);
  // Bumped by Reload, which runs the fetch again.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Ignore an answer that arrives after leaving the screen.
    let isCurrent = true;
    fetchContacts()
      .then((list) => {
        if (!isCurrent) return;
        setContacts(list);
        setStatus("ready");
      })
      .catch((error) => {
        if (!isCurrent) return;
        console.warn("Couldn't load contacts:", error);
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

  return (
    <View style={styles.container}>
      <Stack.Screen options={HEADER_OPTIONS} />

      {status === "loading" && (
        <View style={styles.centre}>
          <ActivityIndicator
            size="large"
            color={AMBER}
            accessibilityLabel="Loading contacts"
          />
          <Text style={styles.message}>Loading contacts…</Text>
        </View>
      )}

      {status === "error" && (
        <View style={styles.centre} accessibilityRole="alert">
          <Text style={styles.errorTitle}>Can&apos;t be reached</Text>
          <Text style={styles.message}>
            Check your connection and try again.
          </Text>
          <ReloadButton onPress={reload} />
        </View>
      )}

      {status === "ready" && (
        <FlatList
          data={contacts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View
              style={styles.card}
              accessible
              accessibilityLabel={`${item.name}. ${item.role}. Phone ${item.phone}. Email ${item.email}`}
            >
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.role}>{item.role}</Text>
              <Text style={styles.phone}>{item.phone}</Text>
              <Text style={styles.email}>{item.email}</Text>
            </View>
          )}
          ItemSeparatorComponent={CardGap}
          // The list came back with nothing in it.
          ListEmptyComponent={
            <View style={styles.centre}>
              <Text style={styles.emptyTitle}>No contacts yet</Text>
              <Text style={styles.message}>
                Service contacts will show here once they&apos;re added.
              </Text>
              <ReloadButton onPress={reload} />
            </View>
          }
          contentContainerStyle={[
            styles.listContent,
            contacts.length === 0 && styles.listEmpty,
          ]}
        />
      )}
    </View>
  );
}

function ReloadButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Reload"
      style={({ pressed }) => [styles.reloadButton, pressed && styles.pressed]}
    >
      <Text style={styles.reloadText}>Reload</Text>
    </Pressable>
  );
}

// Space between contact cards.
function CardGap() {
  return <View style={styles.gap} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  // Loading, error and empty sit in the middle of the screen.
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
  reloadButton: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AMBER,
    backgroundColor: "#1E1E1E",
  },
  reloadText: {
    fontSize: 16,
    fontWeight: "600",
    color: AMBER,
  },
  listContent: {
    padding: 20,
  },
  // Lets the empty message centre in the whole screen.
  listEmpty: {
    flexGrow: 1,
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
  name: {
    fontSize: 17,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  role: {
    marginTop: 2,
    fontSize: 14,
    color: "#A3A3A3",
  },
  phone: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: "600",
    color: AMBER,
  },
  email: {
    marginTop: 2,
    fontSize: 14,
    color: "#A3A3A3",
  },
  pressed: {
    opacity: 0.6,
  },
});
