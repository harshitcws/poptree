import React from "react";

import {
  View,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
} from "react-native";

export default function SplashScreen({ navigation }) {

  return (

    <TouchableOpacity
      activeOpacity={1}
      style={{ flex: 1 }}
      onPress={() => navigation.replace("Login")}
    >

      <ImageBackground
        source={require("../../assets/images/poptree-splash.png")}
        style={styles.container}
        resizeMode="contain"
      >

        {/* DARK OVERLAY */}
        {/* <View style={styles.overlay}>

          <Text style={styles.title}>
            PopTree
          </Text>

          <Text style={styles.subtitle}>
            AI Powered Wood Ecosystem
          </Text>

          <View style={styles.button}>

            <Text style={styles.buttonText}>
              Tap Anywhere To Continue
            </Text>

          </View>

        </View> */}

      </ImageBackground>

    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#ffffff",
    justifyContent: "flex-end",
  },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",

    justifyContent: "flex-end",
    alignItems: "center",

    paddingBottom: 70,
  },

  title: {
    color: "#fff",
    fontSize: 40,
    fontWeight: "bold",
    letterSpacing: 1,
  },

  subtitle: {
    color: "#ddd",
    fontSize: 16,
    marginTop: 10,
    fontWeight: "500",
  },

  button: {
    marginTop: 30,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 30,
  },

  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 15,
  },

});
