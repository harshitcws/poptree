import { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import DeleteAccountLink from "../../components/DeleteAccountLink";
import { logoutAndRedirectToRoleSelection } from "../../utils/userRoleSession";
import { getNurseryPreferences, saveNurseryPreference } from "../../utils/nurseryPreferences";


export default function NurserySettingsScreen({ navigation }) {
  const [preferences, setPreferences] = useState({ notifications: true, darkMode: false, language: "English" });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getNurseryPreferences().then(setPreferences).finally(() => setLoaded(true));
  }, []);

  const savePreference = async (key, value) => {
    try {
      setPreferences(await saveNurseryPreference(key, value));
    } catch {
      Alert.alert("Could not save setting", "Please try again.");
    }
  };

  return (
    <ScrollView style={[styles.container, preferences.darkMode && styles.dark]} contentContainerStyle={styles.content}>
      <DeleteAccountLink navigation={navigation} />
      <TouchableOpacity style={[styles.item, preferences.darkMode && styles.darkItem]} onPress={() => Alert.alert("Language", "Choose your preferred language.", [
        { text: "English", onPress: () => savePreference("language", "English") },
        { text: "हिंदी", onPress: () => savePreference("language", "हिंदी") },
        { text: "Cancel", style: "cancel" },
      ])}>
        <Text style={[styles.itemText, preferences.darkMode && styles.darkText]}>🌐 Language · {preferences.language}</Text>
      </TouchableOpacity>
        <View style={[styles.itemRow, preferences.darkMode && styles.darkItem]}>
        <Text style={[styles.itemText, preferences.darkMode && styles.darkText]}>🔔 Notifications</Text>
        <Switch value={preferences.notifications} onValueChange={(value) => savePreference("notifications", value)} disabled={!loaded} trackColor={{ true: "#166534" }} />
      </View>
      <View style={[styles.itemRow, preferences.darkMode && styles.darkItem]}>
        <Text style={[styles.itemText, preferences.darkMode && styles.darkText]}>🌙 Dark Mode</Text>
        <Switch value={preferences.darkMode} onValueChange={(value) => savePreference("darkMode", value)} disabled={!loaded} trackColor={{ true: "#166534" }} />
      </View>
      <TouchableOpacity style={[styles.item, preferences.darkMode && styles.darkItem]} onPress={() => Alert.alert(
        "Privacy and data policy",
        "Open the account page to review how PopTree handles account data, retention, and deletion.",
        [{ text: "Cancel", style: "cancel" }, { text: "View details", onPress: () => navigation.navigate("AccountDeletion") }]
      )}>
        <Text style={[styles.itemText, preferences.darkMode && styles.darkText]}>🔒 Privacy Policy</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.logoutBtn} onPress={() => logoutAndRedirectToRoleSelection(navigation)}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  content: { padding: 20, paddingBottom: 40 },
  dark: { backgroundColor: "#17221b" },
  darkItem: { backgroundColor: "#d1fae5" },
  item: { backgroundColor: "#fcfffb", padding: 18, borderRadius: 14, marginBottom: 12 },
  itemRow: { backgroundColor: "#fcfffb", paddingHorizontal: 18, paddingVertical: 9, borderRadius: 14, marginBottom: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  itemText: { fontSize: 16, fontWeight: "500", color: "#17221b" },
  darkText: { color: "#17221b" },
  logoutBtn: { backgroundColor: "#dc2626", padding: 18, borderRadius: 14, alignItems: "center", marginTop: 20 },
  logoutText: { color: "#fff", fontWeight: "bold" },
});
