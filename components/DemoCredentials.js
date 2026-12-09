import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { isDemoEnabled } from "../utils/demoSession";

export default function DemoCredentials({ onUse }) {
  if (!isDemoEnabled()) return null;
  return <View style={styles.box}>
    <Text style={styles.title}>Demo Login Credentials</Text>
    <Text selectable style={styles.text}>Mobile Number: 9999999999</Text>
    <Text selectable style={styles.text}>OTP: 123456</Text>
    <Text style={styles.note}>Demo access is read-only. No SMS is sent and no real account is created.</Text>
    {onUse ? <TouchableOpacity accessibilityRole="button" onPress={onUse} style={styles.action}>
      <Text style={styles.link}>Use demo number</Text>
    </TouchableOpacity> : null}
  </View>;
}
const styles = StyleSheet.create({
  box: { width: "100%", marginTop: 20, padding: 16, backgroundColor: "#ecfdf5", borderRadius: 8 },
  title: { color: "#14532d", fontWeight: "700", fontSize: 16, marginBottom: 8 },
  text: { color: "#111827", fontSize: 14, lineHeight: 23 },
  note: { color: "#475569", fontSize: 13, lineHeight: 19, marginTop: 8 },
  action: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  link: { color: "#14532d", fontWeight: "700" },
});
