import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import type { Equipment, EquipmentStatus } from "@/data/equipment";

const AMBER = "#FCBA28";
const STATUSES: EquipmentStatus[] = ["Operational", "Needs service", "Down"];

// The fields this card shows and edits.
export type EquipmentFields = Pick<
  Equipment,
  "title" | "identifier" | "serialNumber" | "location" | "status"
>;

type EquipmentDetailsProps = {
  item: Equipment;
  onSave: (fields: EquipmentFields) => void;
};

function fieldsOf(item: Equipment): EquipmentFields {
  return {
    title: item.title,
    identifier: item.identifier,
    serialNumber: item.serialNumber,
    location: item.location,
    status: item.status,
  };
}

// Newly added equipment has only a name, so its card opens ready to edit.
export function isBlank(item: Equipment) {
  return (
    item.identifier === "" && item.serialNumber === "" && item.location === ""
  );
}

// The details card: identifier + serial number on the left, location +
// status on the right. "Edit" turns it into a form for every field.
export default function EquipmentDetails({
  item,
  onSave,
}: EquipmentDetailsProps) {
  const [isEditing, setIsEditing] = useState(isBlank(item));
  const [draft, setDraft] = useState(fieldsOf(item));

  function update(field: keyof EquipmentFields, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function save() {
    const cleaned: EquipmentFields = {
      title: draft.title.trim(),
      identifier: draft.identifier.trim(),
      serialNumber: draft.serialNumber.trim(),
      location: draft.location.trim(),
      status: draft.status,
    };
    if (cleaned.title === "") return;
    onSave(cleaned);
    setDraft(cleaned);
    setIsEditing(false);
  }

  function cancel() {
    setDraft(fieldsOf(item));
    setIsEditing(false);
  }

  if (!isEditing) {
    return (
      <View style={styles.card}>
        <View style={styles.columns}>
          <View style={styles.column}>
            <Field label="Equipment identifier" value={item.identifier} />
            <Field label="Serial number" value={item.serialNumber} spaced />
          </View>
          <View style={[styles.column, styles.columnRight]}>
            <Field label="Location" value={item.location} alignRight />
            <Text style={[styles.label, styles.spaced, styles.textRight]}>
              Status
            </Text>
            <Text style={[styles.value, STATUS_COLORS[item.status]]}>
              {item.status}
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => setIsEditing(true)}
          accessibilityRole="button"
          accessibilityLabel="Edit equipment details"
          style={({ pressed }) => [
            styles.editButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.editText}>Edit details</Text>
        </Pressable>
      </View>
    );
  }

  const canSave = draft.title.trim() !== "";

  return (
    <View style={[styles.card, styles.cardEditing]}>
      <Input
        label="Name"
        value={draft.title}
        onChange={(value) => update("title", value)}
        placeholder="e.g. Air compressor"
      />
      <Input
        label="Equipment identifier"
        value={draft.identifier}
        onChange={(value) => update("identifier", value)}
        placeholder="e.g. Compressor"
      />
      <Input
        label="Serial number"
        value={draft.serialNumber}
        onChange={(value) => update("serialNumber", value)}
        placeholder="e.g. DEMO-03"
        autoCapitalize="characters"
      />
      <Input
        label="Location"
        value={draft.location}
        onChange={(value) => update("location", value)}
        placeholder="e.g. Welding shop"
      />

      <Text style={styles.label}>Status</Text>
      <View style={styles.statusRow} accessibilityRole="radiogroup">
        {STATUSES.map((status) => {
          const selected = draft.status === status;
          return (
            <Pressable
              key={status}
              onPress={() => update("status", status)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              style={({ pressed }) => [
                styles.statusChip,
                selected && styles.statusChipSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.statusChipText,
                  selected && styles.statusChipTextSelected,
                ]}
              >
                {status}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.formButtons}>
        <Pressable
          onPress={cancel}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.cancelButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={save}
          disabled={!canSave}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.saveButton,
            !canSave && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.saveText}>Save details</Text>
        </Pressable>
      </View>
    </View>
  );
}

type FieldProps = {
  label: string;
  value: string;
  spaced?: boolean;
  alignRight?: boolean;
};

// A label with its value; empty values read "Not set".
function Field({ label, value, spaced, alignRight }: FieldProps) {
  return (
    <>
      <Text
        style={[
          styles.label,
          spaced && styles.spaced,
          alignRight && styles.textRight,
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.value,
          value === "" && styles.notSet,
          alignRight && styles.textRight,
        ]}
      >
        {value === "" ? "Not set" : value}
      </Text>
    </>
  );
}

type InputProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
};

function Input({
  label,
  value,
  onChange,
  placeholder,
  autoCapitalize = "sentences",
}: InputProps) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#737373"
        accessibilityLabel={label}
        autoCapitalize={autoCapitalize}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 24,
    padding: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  cardEditing: {
    borderColor: AMBER,
  },
  columns: {
    flexDirection: "row",
  },
  column: {
    flex: 1,
  },
  columnRight: {
    alignItems: "flex-end",
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: "#737373",
  },
  spaced: {
    marginTop: 14,
  },
  textRight: {
    textAlign: "right",
  },
  value: {
    marginTop: 2,
    fontSize: 17,
    color: "#F5F5F5",
  },
  notSet: {
    fontStyle: "italic",
    color: "#737373",
  },
  statusOperational: {
    color: "#4ADE80",
  },
  statusNeedsService: {
    color: AMBER,
  },
  statusDown: {
    color: "#F87171",
  },
  editButton: {
    alignSelf: "flex-start",
    marginTop: 16,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: AMBER,
  },
  editText: {
    fontSize: 15,
    fontWeight: "600",
    color: AMBER,
  },
  inputGroup: {
    marginBottom: 14,
  },
  input: {
    marginTop: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    color: "#F5F5F5",
    backgroundColor: "#121212",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  statusChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  statusChipSelected: {
    backgroundColor: AMBER,
    borderColor: AMBER,
  },
  statusChipText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#A3A3A3",
  },
  statusChipTextSelected: {
    color: "#121212",
  },
  formButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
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
    backgroundColor: AMBER,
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

// Status text color: green when running, amber when due, red when down.
const STATUS_COLORS: Record<EquipmentStatus, object> = {
  Operational: styles.statusOperational,
  "Needs service": styles.statusNeedsService,
  Down: styles.statusDown,
};
