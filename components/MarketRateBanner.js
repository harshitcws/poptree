import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import BotanicalSurface from "./BotanicalSurface";
import { getDisplayPrice } from "../utils/popwoodApi";

export default function MarketRateBanner({ rate, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.86} accessibilityRole="button" style={styles.touch}>
      <BotanicalSurface style={styles.banner}>
        <View style={styles.content}>
          <Text style={styles.label}>{rate?.title || "Today’s Rates"}</Text>
          <Text style={styles.price} adjustsFontSizeToFit numberOfLines={1} minimumFontScale={0.7}>
            {getDisplayPrice(rate)}
          </Text>
          {rate?.market ? <Text style={styles.caption}>{rate.market}{rate.wood_type ? ` · ${rate.wood_type}` : ""}</Text> : null}
        </View>
        <View style={styles.icon}>
          <Ionicons name="trending-up" size={25} color="#fff" />
        </View>
      </BotanicalSurface>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  touch: { marginHorizontal: 18, marginVertical: 14, borderRadius: 24, elevation: 3, shadowColor: "#14532d", shadowOpacity: 0.16, shadowRadius: 9 },
  banner: { minHeight: 136, borderRadius: 24, padding: 20, flexDirection: "row", alignItems: "center" },
  content: { flex: 1, minWidth: 0 },
  label: { color: "#e2f8e4", fontSize: 15, fontWeight: "700" },
  price: { color: "#fff", fontSize: 31, fontWeight: "800", marginTop: 5, letterSpacing: -0.8 },
  caption: { color: "#d7f3d9", fontSize: 13, fontWeight: "600", marginTop: 5 },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.18)", marginLeft: 8 },
});
