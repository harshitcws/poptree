import React from "react";
import { Alert, Linking, Platform, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

function coordinatesAreValid(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  return latitude !== null && latitude !== undefined && longitude !== null && longitude !== undefined
    && Number.isFinite(lat) && Number.isFinite(lon)
    && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
}

export default function LocationMapButton({
  location,
  latitude,
  longitude,
  iconColor = "#14532d",
  backgroundColor = "#dcfce7",
  size = 22,
  buttonStyle,
  accessibilityLabel = "Open directions to this location",
}) {
  const hasCoordinates = coordinatesAreValid(latitude, longitude);
  const destination = hasCoordinates ? `${Number(latitude)},${Number(longitude)}` : String(location || "").trim();
  if (!destination) return null;

  const openDirections = async () => {
    const encodedDestination = encodeURIComponent(destination);
    const url = Platform.OS === "android"
      ? `google.navigation:q=${encodedDestination}&mode=d`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodedDestination}&travelmode=driving`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Could not open maps", "Please install or enable a maps app and try again.");
    }
  };

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={openDirections}
      style={[styles.button, { backgroundColor }, buttonStyle]}
      hitSlop={8}
    >
      <Ionicons name="map-outline" size={size} color={iconColor} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
});
