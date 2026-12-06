import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ConfirmDialog from "@/components/ConfirmDialog";
import HistoryRow from "@/components/HistoryRow";
import { loadHistory, saveHistory, type HistoryEntry } from "@/lib/history";

const RED = "#F87171";

export default function HistoryScreen() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  // The entry a swipe asked to delete, or null.
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  // Reload each time this tab is opened, so changes made elsewhere
  // (like "Delete all data" on Settings) show up.
  useFocusEffect(
    useCallback(() => {
      // Ignore a load that finishes after leaving this screen.
      let isCurrent = true;
      loadHistory().then((entries) => {
        if (!isCurrent) return;
        setHistory(entries);
        setHasLoaded(true);
      });
      return () => {
        isCurrent = false;
      };
    }, []),
  );

  // "Yes" on the delete pop-up: remove one entry.
  function confirmDelete() {
    if (pendingDeleteId === null) return;
    const updated = history.filter((entry) => entry.id !== pendingDeleteId);
    setHistory(updated);
    saveHistory(updated);
    setPendingDeleteId(null);
  }

  // "Yes" on the Clear all pop-up: empty the history (this page only).
  function confirmClear() {
    setHistory([]);
    saveHistory([]);
    setIsConfirmingClear(false);
  }

  const pendingEntry = history.find((entry) => entry.id === pendingDeleteId);
  const canClear = hasLoaded && history.length > 0;

  return (
    // No header above, so pad the top; the tab bar handles the bottom.
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <Text style={styles.title}>Maintenance History</Text>

      <FlatList
        data={history}
        keyExtractor={(entry) => entry.id}
        renderItem={({ item }) => (
          <HistoryRow entry={item} onRequestDelete={setPendingDeleteId} />
        )}
        ItemSeparatorComponent={RowGap}
        ListEmptyComponent={
          hasLoaded ? (
            <Text style={styles.empty}>No maintenance history.</Text>
          ) : undefined
        }
        style={styles.list}
        contentContainerStyle={styles.listContent}
      />

      {/* Outside the list, so it stays put at the bottom while the
          cards scroll. */}
      <View style={styles.bottomBar}>
        <Pressable
          onPress={() => setIsConfirmingClear(true)}
          disabled={!canClear}
          accessibilityRole="button"
          accessibilityLabel="Clear all maintenance history"
          accessibilityState={{ disabled: !canClear }}
          style={({ pressed }) => [
            styles.clearButton,
            !canClear && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.clearText}>Clear all</Text>
        </Pressable>
      </View>

      {pendingEntry && (
        <ConfirmDialog
          title="Delete this entry?"
          message={`${pendingEntry.equipment} (${pendingEntry.status}, ${pendingEntry.when}) will be removed from the history.`}
          confirmLabel="Yes"
          cancelLabel="No"
          onConfirm={confirmDelete}
          onCancel={() => setPendingDeleteId(null)}
        />
      )}

      {isConfirmingClear && (
        <ConfirmDialog
          title="Clear all history?"
          message="Every entry on this page will be removed. Your equipment and tasks won't change."
          confirmLabel="Yes"
          cancelLabel="No"
          onConfirm={confirmClear}
          onCancel={() => setIsConfirmingClear(false)}
        />
      )}
    </SafeAreaView>
  );
}

// Space between cards.
function RowGap() {
  return <View style={styles.gap} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  bottomBar: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 12,
    marginBottom: 12,
  },
  clearButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: RED,
  },
  clearText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#121212",
  },
  title: {
    marginTop: 12,
    fontSize: 34,
    fontWeight: "700",
    color: "#F5F5F5",
    textAlign: "center",
  },
  list: {
    flex: 1,
    marginTop: 28,
  },
  listContent: {
    paddingBottom: 12,
  },
  gap: {
    height: 12,
  },
  empty: {
    marginTop: 12,
    fontSize: 15,
    color: "#737373",
    textAlign: "center",
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.6,
  },
});
