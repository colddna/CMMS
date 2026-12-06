import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ConfirmDialog from "@/components/ConfirmDialog";
import EquipmentCard from "@/components/EquipmentCard";
import { EQUIPMENT, type Equipment } from "@/data/equipment";
import { loadEquipmentList, saveEquipmentList } from "@/lib/equipmentList";
import { loadAllTasks, removeTasks } from "@/lib/tasks";

export default function HomeScreen() {
  const [equipment, setEquipment] = useState(EQUIPMENT);
  // The card a swipe asked to delete, or null.
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const router = useRouter();

  // Each time this tab comes into view (e.g. back from a detail screen),
  // load the saved equipment list and task lists so the cards are current.
  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;
      Promise.all([loadEquipmentList(), loadAllTasks()]).then(
        ([list, savedTasks]) => {
          if (!isCurrent) return;
          setEquipment(
            list.map((item) => ({
              ...item,
              tasks: savedTasks[item.id] ?? item.tasks,
            })),
          );
        },
      );
      return () => {
        isCurrent = false;
      };
    }, []),
  );

  // Open the detail screen for one card.
  function openEquipment(id: string) {
    router.push({ pathname: "/equipment/[id]", params: { id } });
  }

  // "Yes" on the pop-up: remove the equipment and its saved tasks.
  function confirmDelete() {
    if (pendingDeleteId === null) return;
    const updated = equipment.filter((item) => item.id !== pendingDeleteId);
    setEquipment(updated);
    saveEquipmentList(updated);
    removeTasks(pendingDeleteId);
    setPendingDeleteId(null);
  }

  const pendingItem = equipment.find((item) => item.id === pendingDeleteId);

  // One card. FlatList calls this for each entry as it scrolls into view.
  function renderCard({ item }: { item: Equipment }) {
    return (
      <EquipmentCard
        item={item}
        onOpen={openEquipment}
        onRequestDelete={setPendingDeleteId}
      />
    );
  }

  return (
    // No header above, so pad the top; the tab bar handles the bottom.
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <Text style={styles.title}>My Equipment</Text>
      <Text style={styles.subtitle}>
        Keeping you on track and your equipment.
      </Text>

      <FlatList
        data={equipment}
        keyExtractor={(item) => item.id}
        renderItem={renderCard}
        ItemSeparatorComponent={CardGap}
        ListEmptyComponent={<Text style={styles.empty}>No equipment yet.</Text>}
        ListFooterComponent={
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.addButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.addText}>+ Add equipment</Text>
          </Pressable>
        }
        style={styles.list}
        contentContainerStyle={styles.listContent}
      />

      {pendingItem && (
        <ConfirmDialog
          title={`Remove ${pendingItem.title}?`}
          message="This will remove the equipment."
          confirmLabel="Yes"
          cancelLabel="No"
          onConfirm={confirmDelete}
          onCancel={() => setPendingDeleteId(null)}
        />
      )}
    </SafeAreaView>
  );
}

// Space between cards.
function CardGap() {
  return <View style={styles.gap} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  title: {
    fontSize: 34,
    fontWeight: "700",
    color: "#F5F5F5",
    textAlign: "center",
  },
  subtitle: {
    marginTop: 4,
    fontSize: 16,
    color: "#A3A3A3",
    textAlign: "center",
  },
  list: {
    flex: 1,
    marginTop: 28,
  },
  listContent: {
    paddingBottom: 24,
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
  addButton: {
    alignItems: "center",
    marginTop: 12,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#FCBA28",
  },
  addText: {
    fontSize: 17,
    fontWeight: "700",
    color: "#121212",
  },
  pressed: {
    opacity: 0.6,
  },
});
