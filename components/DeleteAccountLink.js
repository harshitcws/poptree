import React from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function DeleteAccountLink({ navigation }) {
  return <TouchableOpacity accessibilityRole="button" style={styles.row} onPress={() => navigation.navigate("DeleteAccount")}>
    <Ionicons name="person-remove-outline" size={20} color="#b91c1c" />
    <Text style={styles.text}>Delete account</Text>
  </TouchableOpacity>;
}
const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", padding: 18, borderRadius: 8, marginBottom: 12 },
  text: { fontSize: 16, color: "#b91c1c", fontWeight: "600" },
});
