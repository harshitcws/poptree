import React from "react";
import { ImageBackground, StyleSheet } from "react-native";

const HOME_BACKGROUND = require("../assets/images/poptree-background-dashboard.jpg");
const AUTH_BACKGROUND = require("../assets/images/poptree-background-auth.jpg");

export default function BotanicalBackdrop({ children, variant = "dashboard" }) {
  return (
    <ImageBackground
      source={variant === "auth" ? AUTH_BACKGROUND : HOME_BACKGROUND}
      resizeMode="stretch"
      imageProps={{ accessible: false, importantForAccessibility: "no" }}
      style={styles.page}
    >
      {children}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#eff6ee" },
});
