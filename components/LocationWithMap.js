import React from "react";
import { StyleSheet, Text, View } from "react-native";
import LocationMapButton from "./LocationMapButton";

export default function LocationWithMap({
  location,
  latitude,
  longitude,
  prefix = "",
  textStyle,
  rowStyle,
  buttonStyle,
  iconColor,
  backgroundColor,
  size,
  numberOfLines,
}) {
  const address = String(location || "").trim();
  if (!address && (latitude == null || longitude == null)) return null;

  return (
    <View style={[styles.row, rowStyle]}>
      <Text style={[styles.text, textStyle]} numberOfLines={numberOfLines}>
        {prefix}{address || `${Number(latitude).toFixed(5)}, ${Number(longitude).toFixed(5)}`}
      </Text>
      <LocationMapButton
        location={address}
        latitude={latitude}
        longitude={longitude}
        iconColor={iconColor}
        backgroundColor={backgroundColor}
        size={size}
        buttonStyle={buttonStyle}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  text: { flex: 1, minWidth: 0, flexShrink: 1, color: "#444", fontSize: 15, lineHeight: 21 },
});
