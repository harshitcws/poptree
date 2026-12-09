import React, {
  useEffect,
  useState,
} from "react";

import {
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import LocationMapButton from "./LocationMapButton";

import {
  subscribeToNurseryListings,
} from "../utils/firestoreData";

const money = (value) =>
  `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

function DetailRow({
  icon,
  text,
  mapLocation,
  latitude,
  longitude,
}) {
  return (
    <View style={styles.detailRow}>
      <Ionicons
        name={icon}
        size={14}
        color="#166534"
      />
      <Text
        style={styles.detailText}
        numberOfLines={1}
      >
        {text}
      </Text>
      {mapLocation ? <LocationMapButton location={mapLocation} latitude={latitude} longitude={longitude} size={18} buttonStyle={styles.mapButton} /> : null}
    </View>
  );
}

function NurseryCard({
  nursery,
}) {
  return (
    <View style={styles.nurseryCard}>
      <View style={styles.cardTopRow}>
        <View style={styles.iconCircle}>
          <Ionicons
            name="leaf-outline"
            size={19}
            color="#14532d"
          />
        </View>
        <View style={styles.statusPill}>
          <Text style={styles.statusText}>Live</Text>
        </View>
      </View>

      <Text
        style={styles.nurseryName}
        numberOfLines={1}
      >
        {nursery.nurseryName}
      </Text>
      <Text
        style={styles.variety}
        numberOfLines={1}
      >
        {nursery.variety}
      </Text>

      <Text style={styles.rate}>
        {money(nursery.price)} / plant
      </Text>

      <DetailRow
        icon="calendar-outline"
        text={
          nursery.bookingStartDate +
          " - " +
          nursery.bookingEndDate
        }
      />
      <DetailRow
        icon="location-outline"
        text={nursery.location}
        mapLocation={nursery.location}
        latitude={nursery.latitude}
        longitude={nursery.longitude}
      />
      <DetailRow
        icon="cube-outline"
        text={
          Number(nursery.quantity || 0).toLocaleString("en-IN") +
          " plants"
        }
      />
    </View>
  );
}

export default function NurseryListingsSlider({
  navigation,
  data,
  isLoading = false,
  errorMessage = "",
}) {
  const [localNurseries, setNurseries] = useState([]);
  const nurseries = data || localNurseries;

  useEffect(() => {
    if (data !== undefined) return undefined;
    return subscribeToNurseryListings(
      setNurseries,
      () => setNurseries([])
    );
  }, [data]);

  const previewNurseries = nurseries.slice(0, 4);

  return (
    <View style={styles.containerCard}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.kicker}>
            Nursery Network
          </Text>
          <Text style={styles.title}>
            Available Plants
          </Text>
        </View>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>
            {isLoading ? "..." : `${nurseries.length} Live`}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.sliderContent}
      >
        {previewNurseries.length === 0 ? (
          <View style={styles.emptyPreview}>
            {isLoading ? <ActivityIndicator color="#166534" /> : null}
            <Text style={styles.emptyText}>
              {isLoading ? "Loading nurseries..." : errorMessage || "No nursery listings available."}
            </Text>
          </View>
        ) : null}

        {previewNurseries.map((nursery) => (
          <NurseryCard
            key={nursery.id}
            nursery={nursery}
          />
        ))}

        <TouchableOpacity
          style={styles.seeAllCard}
          activeOpacity={0.84}
          onPress={() =>
            navigation.navigate("NurseryDirectory")
          }
        >
          <View style={styles.seeAllIcon}>
            <Ionicons
              name="arrow-forward"
              size={22}
              color="#fff"
            />
          </View>
          <Text style={styles.seeAllTitle}>
            See All
          </Text>
          <Text style={styles.seeAllText}>
            View every available nursery listing
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  containerCard: {
    backgroundColor: "#fff",
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 20,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  kicker: {
    color: "#166534",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  title: {
    color: "#111827",
    fontSize: 19,
    fontWeight: "800",
    marginTop: 4,
  },
  countBadge: {
    backgroundColor: "#ecfdf5",
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: "#bbf7d0",
  },
  countText: {
    color: "#14532d",
    fontSize: 12,
    fontWeight: "800",
  },
  sliderContent: {
    paddingLeft: 18,
    paddingRight: 18,
  },
  nurseryCard: {
    width: 230,
    minHeight: 190,
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    padding: 14,
    marginRight: 13,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 14,
    backgroundColor: "#dcfce7",
    alignItems: "center",
    justifyContent: "center",
  },
  statusPill: {
    backgroundColor: "#fff7ed",
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 9,
  },
  statusText: {
    color: "#9a3412",
    fontSize: 11,
    fontWeight: "800",
  },
  nurseryName: {
    color: "#111827",
    fontSize: 17,
    fontWeight: "800",
  },
  variety: {
    color: "#64748b",
    fontSize: 13,
    marginTop: 5,
    fontWeight: "600",
  },
  rate: {
    color: "#14532d",
    fontSize: 19,
    fontWeight: "900",
    marginTop: 8,
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  detailText: {
    color: "#475569",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 6,
    flex: 1,
  },
  mapButton: { width: 34, height: 34, borderRadius: 10 },
  emptyPreview: {
    width: 230,
    minHeight: 190,
    borderRadius: 16,
    backgroundColor: "#f8fafc",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    marginRight: 13,
  },
  emptyText: {
    color: "#64748b",
    textAlign: "center",
    lineHeight: 20,
  },
  seeAllCard: {
    width: 150,
    minHeight: 190,
    borderRadius: 16,
    backgroundColor: "#14532d",
    padding: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  seeAllIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  seeAllTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "900",
  },
  seeAllText: {
    color: "#d1fae5",
    textAlign: "center",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 7,
    fontWeight: "600",
  },
});
