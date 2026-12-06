import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EQUIPMENT, type Equipment } from "@/data/equipment";
import { loadAllTasks } from "@/lib/tasks";

// Placeholder picture for every row until each has its own icon.
const PLACEHOLDER_IMAGE = require("@/assets/images/icon.png");

// "1 maintenance task" / "4 maintenance tasks"
function taskCountLabel(count: number) {
  return `${count} maintenance ${count === 1 ? "task" : "tasks"}`;
}

// "1 task due" / "3 tasks due"
function tasksDueLabel(count: number) {
  return `${count} ${count === 1 ? "task" : "tasks"} due`;
}

export default function HomeScreen() {
  const [equipment, setEquipment] = useState(EQUIPMENT);
  const router = useRouter();

  // Each time this tab comes into view (e.g. back from a detail screen),
  // swap in any saved task lists so the cards show the latest tasks.
  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;
      loadAllTasks().then((saved) => {
        if (!isCurrent) return;
        setEquipment(
          EQUIPMENT.map((item) => ({
            ...item,
            tasks: saved[item.id] ?? item.tasks,
          })),
        );
      });
      return () => {
        isCurrent = false;
      };
    }, []),
  );

  // Open the detail screen for one card.
  function openEquipment(id: string) {
    router.push({ pathname: "/equipment/[id]", params: { id } });
  }

  // One card. FlatList calls this for each entry as it scrolls into view.
  function renderCard({ item }: { item: Equipment }) {
    const taskCount = taskCountLabel(item.tasks.length);
    // Placeholder: tasks have no due dates yet, so every task counts as
    // due. This will use real due dates once they're connected.
    const tasksDue = tasksDueLabel(item.tasks.length);

    return (
      // The card is a plain View: the card's Pressable and the > button
      // sit side by side (a button can't go inside a button).
      <View style={styles.card}>
        <Pressable
          onPress={() => openEquipment(item.id)}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}. ${taskCount}. ${tasksDue}`}
          style={({ pressed }) => [styles.cardMain, pressed && styles.pressed]}
        >
          <Image
            source={PLACEHOLDER_IMAGE}
            style={styles.cardImage}
            accessibilityIgnoresInvertColors
          />
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.taskCount}>{taskCount}</Text>
            <Text style={styles.tasksDue}>{tasksDue}</Text>
          </View>
        </Pressable>
        <Pressable
          onPress={() => openEquipment(item.id)}
          accessibilityRole="button"
          accessibilityLabel={`Open ${item.title}`}
          hitSlop={8}
          style={({ pressed }) => [
            styles.chevronButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.chevron}>&gt;</Text>
        </Pressable>
      </View>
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
  card: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  cardMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  cardImage: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  cardText: {
    flex: 1,
    marginHorizontal: 14,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  taskCount: {
    marginTop: 2,
    fontSize: 14,
    color: "#A3A3A3",
  },
  tasksDue: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "600",
    color: "#FCBA28",
  },
  chevronButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  chevron: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FCBA28",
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
