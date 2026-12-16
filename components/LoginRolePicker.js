import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const roles = [
  { name: "Farmer", icon: "leaf-outline" },
  { name: "Contractor", icon: "construct-outline" },
  { name: "Nursery", icon: "flower-outline" },
];

export default function LoginRolePicker({ value, onChange, disabled }) {
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <View style={styles.headingMark} />
        <View style={styles.headingCopy}>
          <Text style={styles.label}>Choose your role</Text>
          <Text style={styles.hint}>Select how you use PopTree</Text>
        </View>
      </View>
      <View style={styles.options}>
        {roles.map(({ name, icon }) => {
          const selected = value === name;
          return (
            <TouchableOpacity key={name} accessibilityRole="button"
              accessibilityState={{ selected, disabled }} disabled={disabled}
              onPress={() => onChange(name)} activeOpacity={0.75}
              style={[styles.option, selected && styles.selected]}>
              <View style={[styles.iconWrap, selected && styles.selectedIconWrap]}>
                <Ionicons name={icon} size={22} color={selected ? "#166534" : "#317348"} />
              </View>
              <Text style={[styles.optionText, selected && styles.selectedText]}>{name}</Text>
              {selected ? <Ionicons style={styles.check} name="checkmark-circle" size={17} color="#166534" /> : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 16 },
  heading: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  headingMark: { width: 4, height: 34, borderRadius: 3, backgroundColor: "#168347", marginRight: 10 },
  headingCopy: { flex: 1 },
  label: { color: "#17251b", fontSize: 16, fontWeight: "800" },
  hint: { color: "#718078", fontSize: 12, marginTop: 2 },
  options: { flexDirection: "row", gap: 9 },
  option: {
    position: "relative", flex: 1, minWidth: 0, minHeight: 82,
    alignItems: "center", justifyContent: "center", gap: 5,
    backgroundColor: "#fcfffb", borderWidth: 1, borderColor: "#d5e5d4",
    borderRadius: 17, paddingHorizontal: 3, paddingVertical: 9,
  },
  selected: { backgroundColor: "#f0f8ef", borderColor: "#168347", borderWidth: 1.5 },
  iconWrap: { width: 34, height: 34, borderRadius: 12, backgroundColor: "#e9f5e9", alignItems: "center", justifyContent: "center" },
  selectedIconWrap: { backgroundColor: "#d9f0dc" },
  optionText: { color: "#244832", fontSize: 13, fontWeight: "700", textAlign: "center" },
  selectedText: { color: "#14532d", fontWeight: "800" },
  check: { position: "absolute", top: 6, right: 6 },
});
