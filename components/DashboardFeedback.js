import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

export default function DashboardFeedback({ isLoading, errorMessage, color = "#166534" }) {
  if (!isLoading && !errorMessage) return null;
  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      {isLoading ? <ActivityIndicator size="small" color={color} /> : null}
      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginHorizontal: 20, marginVertical: 10, flexDirection: "row", alignItems: "center", gap: 8 },
  error: { color: "#92400e", fontSize: 13, lineHeight: 19, flex: 1 },
});
