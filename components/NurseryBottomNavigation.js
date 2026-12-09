import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ITEMS = [
  { key: "home", label: "Home", icon: "home", route: "NurseryHome" },
  { key: "orders", label: "Orders", icon: "cart", route: "Orders" },
  { key: "add", label: "", icon: "add", route: "AddPlant" },
  { key: "earnings", label: "Earnings", icon: "wallet", route: "NurseryEarnings" },
  { key: "profile", label: "Profile", icon: "person", route: "NurseryProfile" },
];

function selectedItem(routeName) {
  if (routeName === "NurseryHome") return "home";
  if (["Orders", "NurseryOrders"].includes(routeName)) return "orders";
  if (["AddPlant", "PlantLocation", "PlantPhotos", "PlantReview", "PlantPublished"].includes(routeName)) return "add";
  if (routeName === "NurseryEarnings") return "earnings";
  return "profile";
}

export default function NurseryBottomNavigation({ navigationRef, routeName }) {
  const insets = useSafeAreaInsets();
  const selected = selectedItem(routeName);

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {ITEMS.map((item) => {
        const active = selected === item.key;
        return (
          <TouchableOpacity
            key={item.key}
            accessibilityRole="button"
            accessibilityLabel={item.label || "Add plant listing"}
            style={item.key === "add" ? styles.addButton : styles.item}
            activeOpacity={0.8}
            onPress={() => navigationRef.current?.navigate(item.route)}
          >
            <Ionicons
              name={item.icon}
              size={item.key === "add" ? 32 : 23}
              color={item.key === "add" ? "#fff" : active ? "#166534" : "#777"}
            />
            {item.label ? (
              <Text style={active ? styles.activeLabel : styles.label}>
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
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#e5e7eb",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 10,
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
  },
  addButton: {
    width: 62,
    height: 62,
    marginTop: -26,
    borderRadius: 31,
    backgroundColor: "#166534",
    alignItems: "center",
    justifyContent: "center",
  },
  label: { marginTop: 3, color: "#777", fontSize: 11 },
  activeLabel: { marginTop: 3, color: "#166534", fontSize: 11, fontWeight: "700" },
});
