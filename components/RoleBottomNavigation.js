import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const NAVIGATIONS = {
  FarmerHome: [
    { key: "home", label: "Home", icon: "home", route: "FarmerHome" },
    { key: "market", label: "Market", icon: "storefront-outline", route: "Market" },
    { key: "add", label: "", icon: "add", route: "AddTreeListing", action: true },
    { key: "bids", label: "Bids", icon: "wallet-outline", route: "FarmerBids" },
    { key: "profile", label: "Profile", icon: "person-outline", route: "FarmerProfile" },
  ],
  ContractorHome: [
    { key: "home", label: "Home", icon: "home", route: "ContractorHome" },
    { key: "market", label: "Market", icon: "storefront-outline", route: "Market" },
    { key: "bids", label: "Bids", icon: "wallet-outline", route: "ContractorBids" },
    { key: "orders", label: "Orders", icon: "briefcase-outline", route: "Orders" },
    { key: "profile", label: "Profile", icon: "person-outline", route: "ContractorProfile" },
  ],
  AadtiHome: [
    { key: "home", label: "Home", icon: "home", route: "AadtiHome" },
    { key: "bills", label: "Billing", icon: "receipt-outline", route: "Bills" },
    { key: "market", label: "Market", icon: "storefront-outline", route: "Market" },
    { key: "reports", label: "Reports", icon: "document-text-outline", route: "Reports" },
    { key: "profile", label: "Profile", icon: "person-outline", route: "AadtiProfile" },
  ],
  NurseryHome: [
    { key: "home", label: "Home", icon: "home", route: "NurseryHome" },
    { key: "orders", label: "Orders", icon: "cart-outline", route: "Orders" },
    { key: "add", label: "", icon: "add", route: "AddPlant", action: true },
    { key: "earnings", label: "Earnings", icon: "wallet-outline", route: "NurseryEarnings" },
    { key: "profile", label: "Profile", icon: "person-outline", route: "NurseryProfile" },
  ],
  TransporterHome: [
    { key: "home", label: "Home", icon: "home", route: "TransporterHome" },
    { key: "trips", label: "Trips", icon: "car-outline", route: "TransporterTrips" },
    { key: "add", label: "", icon: "add", route: "AddTrip", action: true },
    { key: "earnings", label: "Earnings", icon: "wallet-outline", route: "TransporterEarnings" },
    { key: "profile", label: "Profile", icon: "person-outline", route: "TransporterProfile" },
  ],
};

const ADD_FLOW_ROUTES = new Set([
  "AddTreeListing", "AddPlant", "PlantLocation", "PlantPhotos", "PlantReview", "PlantPublished", "AddTrip",
]);

export const ROLE_MAIN_FOOTER_ROUTES = {
  FarmerHome: new Set(["FarmerHome", "Market", "FarmerBids", "FarmerProfile"]),
  ContractorHome: new Set(["ContractorHome", "Market", "ContractorBids", "Orders", "ContractorProfile"]),
  AadtiHome: new Set(["AadtiHome", "Market", "Bills", "Reports", "AadtiProfile"]),
  NurseryHome: new Set(["NurseryHome", "Orders", "AddPlant", "PlantLocation", "PlantPhotos", "PlantReview", "PlantPublished", "NurseryListings", "NurseryProfile", "NurseryEarnings", "NurseryEditProfile", "NurserySettings", "NurseryNotifications", "NurseryMessages"]),
  TransporterHome: new Set(["TransporterHome", "TransporterTrips", "TransporterDeliveries", "TransporterEarnings", "TransporterProfile"]),
};

export default function RoleBottomNavigation({ navigationRef, roleHomeRoute, routeName }) {
  const insets = useSafeAreaInsets();
  const items = NAVIGATIONS[roleHomeRoute] || [];
  const activeRoute = ADD_FLOW_ROUTES.has(routeName) && items.some((item) => item.action)
    ? items.find((item) => item.action)?.route
    : routeName;

  if (!items.length) return null;

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {items.map((item) => {
        const active = item.route === activeRoute;
        return (
          <TouchableOpacity
            key={item.key}
            accessibilityRole="button"
            accessibilityLabel={item.label || "Add listing"}
            accessibilityState={{ selected: active }}
            style={item.action ? styles.actionSlot : styles.item}
            activeOpacity={0.8}
            onPress={() => navigationRef.current?.navigate(item.route)}
          >
            <View style={item.action ? styles.actionButton : [styles.tabIcon, active && styles.activeIcon]}>
              <Ionicons
                name={item.icon}
                size={item.action ? 30 : 23}
                color={item.action ? "#fff" : active ? "#166534" : "#777"}
              />
            </View>
            {item.label ? (
              <Text numberOfLines={1} style={active ? styles.activeLabel : styles.label}>
                {item.label}
              </Text>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 78,
    paddingTop: 8,
    backgroundColor: "#fcfffb",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#dceadc",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    shadowColor: "#10251a",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 12,
  },
  item: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 5,
    paddingHorizontal: 2,
  },
  actionSlot: {
    width: 66,
    alignItems: "center",
    justifyContent: "center",
  },
  tabIcon: { width: 40, height: 30, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  activeIcon: { backgroundColor: "#def4e1" },
  actionButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#166534",
    alignItems: "center",
    justifyContent: "center",
  },
  label: { marginTop: 3, color: "#777", fontSize: 11, fontWeight: "500" },
  activeLabel: { marginTop: 3, color: "#166534", fontSize: 11, fontWeight: "800" },
});
