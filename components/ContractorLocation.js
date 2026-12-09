import React from "react";
import { StyleSheet, Text, View } from "react-native";
import LocationMapButton from "./LocationMapButton";

export default function ContractorLocation({ location, latitude, longitude }) {
  return (
    <View style={styles.row}>
      <View style={styles.textWrap}>
        <Text style={styles.label}>Location</Text>
        <Text style={styles.address} selectable>{location || "Location unavailable"}</Text>
      </View>
      <LocationMapButton location={location} latitude={latitude} longitude={longitude} size={23} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  textWrap: { flex: 1, minWidth: 0 },
  label: { color: "#64748b", fontSize: 13, fontWeight: "600", marginBottom: 3 },
  address: { color: "#444", fontSize: 15, lineHeight: 21, flexShrink: 1 },
});
