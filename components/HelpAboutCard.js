import React, { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const details = [
  ["Vision", "Make timber and nursery trade more transparent, structured, and accessible across the ecosystem."],
  ["Mission", "Give farmers, contractors, and nurseries practical tools for daily marketplace operations."],
  ["The challenge", "Timber workflows can be fragmented across calls, manual notes, unstructured pricing, and disconnected participants."],
  ["The solution", "PopTree brings listings, discovery, bidding, bookings, market rates, profiles, and role-specific management into one digital workflow."],
];

export default function HelpAboutCard() {
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.icon}><Ionicons name="help-buoy-outline" size={23} color="#205c40" /></View>
        <View style={styles.heading}>
          <Text style={styles.title}>Help & About</Text>
          <Text style={styles.caption}>Support and information</Text>
        </View>
      </View>
      <View style={styles.help}>
        <Text style={styles.sectionTitle}>Using PopTree</Text>
        <Text style={styles.body}>Use your Home dashboard and navigation bar to find role-specific tools. Open Profile to manage your account and preferences.</Text>
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded }} style={styles.toggle} onPress={() => setExpanded(!expanded)}>
        <Text style={styles.sectionTitle}>About PopTree</Text>
        <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={20} color="#205c40" />
      </TouchableOpacity>
      {expanded && (
        <View style={styles.about}>
          <Text style={styles.body}>PopTree connects farmers, contractors, and nurseries through a shared digital marketplace for listings, discovery, bidding, bookings, and role-specific management.</Text>
          {details.map(([label, body]) => (
            <View key={label} style={styles.detail}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.body}>{body}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginTop: 18, marginBottom: 18, padding: 18, borderRadius: 22, backgroundColor: "#ffffff", borderWidth: 1, borderColor: "#dce6d8" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  icon: { width: 44, height: 44, borderRadius: 15, backgroundColor: "#e5f1e4", alignItems: "center", justifyContent: "center" },
  heading: { flex: 1 },
  title: { color: "#183629", fontSize: 21, fontWeight: "800" },
  caption: { color: "#58695e", fontSize: 13, marginTop: 2 },
  help: { backgroundColor: "#f1f6ef", borderRadius: 15, padding: 14 },
  sectionTitle: { color: "#205c40", fontSize: 16, fontWeight: "700" },
  body: { color: "#46574d", fontSize: 14, lineHeight: 21, marginTop: 5 },
  toggle: { minHeight: 48, marginTop: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  about: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: "#dce6d8" },
  detail: { marginTop: 12 },
  label: { color: "#263d30", fontSize: 14, fontWeight: "700" },
});
