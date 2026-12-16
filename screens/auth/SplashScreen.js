import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity } from "react-native";

export default function SplashScreen({ navigation }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Continue to login"
      activeOpacity={0.9}
      style={styles.container}
      onPress={() => navigation.replace("Login")}
    >
      <Image source={require("../../assets/images/PopTree_logo.png")} style={styles.logo} resizeMode="contain" />
      <Text style={styles.caption}>Tap to continue</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  logo: { width: 180, height: 180 },
  caption: { color: "#205c40", fontSize: 15, fontWeight: "600", marginTop: 18 },
});
