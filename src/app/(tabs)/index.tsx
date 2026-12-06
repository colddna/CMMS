import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ConfirmDialog from "@/components/ConfirmDialog";
import EquipmentCard from "@/components/EquipmentCard";
import { EQUIPMENT, type Equipment } from "@/data/equipment";
import {
  createEquipment,
  loadEquipmentList,
  saveEquipmentList,
} from "@/lib/equipmentList";
import { deletePhoto } from "@/lib/photos";
import { updateReminders } from "@/lib/reminders";
import { loadAllTasks, removeTasks } from "@/lib/tasks";

// Screens at least this wide (in pixels) show two columns of cards.
const TWO_COLUMN_WIDTH = 700;
// Space between cards, down and across.
const CARD_GAP = 12;

export default function HomeScreen() {
  const [equipment, setEquipment] = useState(EQUIPMENT);
  // The card a swipe asked to delete, or null.
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  // "+ Add equipment" turns into a name box while this is true.
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState("");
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
    const removed = equipment.find((item) => item.id === pendingDeleteId);
    const updated = equipment.filter((item) => item.id !== pendingDeleteId);
    deletePhoto(removed?.photoUri);
    setEquipment(updated);
    Promise.all([saveEquipmentList(updated), removeTasks(pendingDeleteId)])
      // Drops reminders no other equipment's tasks need.
      .then(updateReminders);
    setPendingDeleteId(null);
  }

  // "Add" in the name box: a new card with just the name; the rest is
  // filled in on its detail screen.
  function addEquipment() {
    const name = newName.trim();
    if (name === "") return;
    const updated = [...equipment, createEquipment(name)];
    setEquipment(updated);
    saveEquipmentList(updated);
    setNewName("");
    setIsAdding(false);
  }

  function cancelAdd() {
    setNewName("");
    setIsAdding(false);
  }

  const pendingItem = equipment.find((item) => item.id === pendingDeleteId);

  // The screen's width, kept up to date when a phone rotates or a
  // browser window is resized. Wide screens (tablets, landscape, desktop)
  // get two columns of cards; phones get one.
  const { width } = useWindowDimensions();
  const numColumns = width >= TWO_COLUMN_WIDTH ? 2 : 1;

  // One card. FlatList calls this for each entry as it scrolls into view.
  function renderCard({ item, index }: { item: Equipment; index: number }) {
    const card = (
      <EquipmentCard
        item={item}
        onOpen={openEquipment}
        onRequestDelete={setPendingDeleteId}
      />
    );
    if (numColumns === 1) return card;
    // In two columns, a card left on its own in the last row stays
    // half-width instead of stretching across.
    const isAlone =
      index === equipment.length - 1 && equipment.length % 2 === 1;
    return (
      <View style={[styles.cell, isAlone && styles.cellAlone]}>{card}</View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      {/* No header above, so pad the top; the tab bar handles the bottom. */}
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <Text style={styles.title}>My Equipment</Text>
        <Text style={styles.subtitle}>
          Keeping you on track and your equipment.
        </Text>

        <KeyboardAvoidingView
          style={styles.list}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <FlatList
            // FlatList can't change its column count while showing, so a
            // new key makes it start fresh when the layout switches.
            key={numColumns}
            numColumns={numColumns}
            columnWrapperStyle={numColumns > 1 ? styles.row : undefined}
            data={equipment}
            keyExtractor={(item) => item.id}
            renderItem={renderCard}
            ItemSeparatorComponent={CardGap}
            ListEmptyComponent={
              <Text style={styles.empty}>
                Let&apos;s add your first piece of equipment.
              </Text>
            }
            keyboardShouldPersistTaps="handled"
            style={styles.flatList}
            contentContainerStyle={styles.listContent}
          />

          {/* Outside the list, so it stays put while the cards scroll. */}
          {isAdding ? (
            <View style={styles.addForm}>
              <TextInput
                value={newName}
                onChangeText={setNewName}
                onSubmitEditing={addEquipment}
                placeholder="Equipment name, e.g. Drill press"
                placeholderTextColor="#737373"
                accessibilityLabel="New equipment name"
                autoFocus
                returnKeyType="done"
                style={styles.input}
              />
              <View style={styles.formButtons}>
                <Pressable
                  onPress={cancelAdd}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.cancelButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={addEquipment}
                  disabled={newName.trim() === ""}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.saveButton,
                    newName.trim() === "" && styles.disabled,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.saveText}>Add</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              onPress={() => setIsAdding(true)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.addButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.addText}>+ Add equipment</Text>
            </Pressable>
          )}
        </KeyboardAvoidingView>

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
    </KeyboardAvoidingView>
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
  flatList: {
    flex: 1,
  },
  // Two-column layout: the gap between the columns...
  row: {
    gap: CARD_GAP,
  },
  // ...each card takes half the row...
  cell: {
    flex: 1,
  },
  // ...and a card alone in the last row takes half the width, less half
  // the gap, so it lines up with the cards above it.
  cellAlone: {
    maxWidth: "50%",
    paddingRight: CARD_GAP / 2,
  },
  listContent: {
    paddingBottom: 12,
  },
  gap: {
    height: CARD_GAP,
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
    marginBottom: 12,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#FCBA28",
  },
  addText: {
    fontSize: 17,
    fontWeight: "700",
    color: "#121212",
  },
  addForm: {
    marginTop: 12,
    marginBottom: 12,
    padding: 14,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FCBA28",
    gap: 10,
  },
  input: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    color: "#F5F5F5",
    backgroundColor: "#121212",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  formButtons: {
    flexDirection: "row",
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  cancelText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  saveButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: "#FCBA28",
  },
  saveText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#121212",
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.6,
  },
});
