import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export function DashboardActionIcon({ name }) {
  return <View style={styles.iconCircle}><Ionicons name={name} size={25} color="#126333" /></View>;
}

export function DashboardSectionTitle({ children }) {
  return <View style={styles.heading}><View style={styles.marker} /><Text style={styles.title}>{children}</Text></View>;
}

const styles = StyleSheet.create({
  iconCircle: { width: 44, height: 44, borderRadius: 16, backgroundColor: "#dff5e3", alignItems: "center", justifyContent: "center" },
  heading: { flexDirection: "row", alignItems: "center", marginHorizontal: 18, marginTop: 8, marginBottom: 14 },
  marker: { width: 4, height: 22, borderRadius: 2, backgroundColor: "#168443", marginRight: 9 },
  title: { color: "#18251d", fontSize: 21, fontWeight: "800", letterSpacing: -0.4, flexShrink: 1 },
});
