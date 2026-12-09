import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const MENU_ICONS = {
  "Edit Profile": "person-circle-outline",
  "My Listings": "albums-outline",
  "My Bids": "pricetags-outline",
  "My Booking": "calendar-outline",
  "My Orders": "receipt-outline",
  "Orders & Bookings": "calendar-outline",
  Orders: "receipt-outline",
  Listings: "albums-outline",
  Earnings: "wallet-outline",
  Settings: "settings-outline",
  "Delete account": "person-remove-outline",
  Farmers: "people-outline",
  Bills: "document-text-outline",
  Reports: "bar-chart-outline",
  "Won Deals": "trophy-outline",
  Trips: "car-outline",
  "Active Trips": "car-outline",
  Deliveries: "cube-outline",
  Dashboard: "grid-outline",
  Market: "storefront-outline",
  "Create Bill": "document-attach-outline",
  "Settled Deals": "trophy-outline",
};

export default function ProfileMenuItem({ label, accentColor = "#166534", onPress }) {
  const icon = MENU_ICONS[label] || "ellipse-outline";
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.row}
      onPress={onPress}
      activeOpacity={0.72}
    >
      <View style={[styles.iconWrap, { backgroundColor: `${accentColor}12` }]}>
        <Ionicons name={icon} size={20} color={accentColor} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Ionicons name="chevron-forward" size={19} color="#94a3b8" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e2e8f0",
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  label: { flex: 1, color: "#1f2937", fontSize: 16, fontWeight: "600" },
});
