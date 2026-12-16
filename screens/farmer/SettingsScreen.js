import BotanicalSurface from "../../components/BotanicalSurface";
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import DeleteAccountLink from "../../components/DeleteAccountLink";
import { logoutAndRedirectToRoleSelection } from "../../utils/userRoleSession";

const preferences = [
  ["language-outline", "Language"],
  ["notifications-outline", "Notifications"],
  ["moon-outline", "Dark Mode"],
  ["lock-closed-outline", "Privacy Policy"],
];

export default function SettingsScreen({ navigation }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <BotanicalSurface style={styles.intro}>
        <View style={styles.introIcon}><Ionicons name="settings-outline" size={24} color="#205c40" /></View>
        <View style={styles.copy}>
          <Text style={styles.title}>Account settings</Text>
          <Text style={styles.subtitle}>Manage your account and preferences.</Text>
        </View>
      </BotanicalSurface>
      <Text style={styles.section}>Preferences</Text>
      <View style={styles.group}>
        {preferences.map(([icon, label]) => (
          <View key={label} style={styles.row}>
            <View style={styles.icon}><Ionicons name={icon} size={20} color="#205c40" /></View>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.unavailable}>Unavailable</Text>
          </View>
        ))}
      </View>
      <Text style={styles.section}>Account actions</Text>
      <DeleteAccountLink navigation={navigation} />
      <TouchableOpacity accessibilityRole="button" style={styles.logout} onPress={() => logoutAndRedirectToRoleSelection(navigation)}>
        <Ionicons name="log-out-outline" size={20} color="#a53024" />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  content: { padding: 18, paddingBottom: 36 },
  intro: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 20, backgroundColor: "#164c36" },
  introIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: "#dcebd8", alignItems: "center", justifyContent: "center" },
  copy: { flex: 1 },
  title: { color: "#fff", fontSize: 21, fontWeight: "800" },
  subtitle: { color: "#d3e9d8", fontSize: 13, marginTop: 3 },
  section: { color: "#203d2d", fontSize: 18, fontWeight: "800", marginTop: 22, marginBottom: 10 },
  group: { backgroundColor: "#fff", borderRadius: 20, borderWidth: 1, borderColor: "#dce6d8", paddingHorizontal: 14 },
  row: { flexDirection: "row", alignItems: "center", minHeight: 62, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#dce6d8" },
  icon: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#e5f1e4", alignItems: "center", justifyContent: "center" },
  label: { flex: 1, color: "#183126", fontSize: 15, fontWeight: "700" },
  unavailable: { color: "#58695e", fontSize: 11 },
  logout: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 50, borderRadius: 14, backgroundColor: "#fff2ef", borderWidth: 1, borderColor: "#efc9c2" },
  logoutText: { color: "#a53024", fontWeight: "700", fontSize: 15 },
});
