import { BotanicalArtwork } from "./BotanicalSurface";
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
  useWindowDimensions,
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
  onPress,
  width,
}) {
  const bookingWindow = [nursery.bookingStartDate, nursery.bookingEndDate].filter(Boolean).join(" – ");
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`Open ${nursery.nurseryName || "nursery"} listing`}
      activeOpacity={0.82}
      onPress={onPress}
      style={[styles.nurseryCard, { width }]}
    >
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
        text={bookingWindow || "Booking dates not set"}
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
    </TouchableOpacity>
  );
}

export default function NurseryListingsSlider({
  navigation,
  data,
  isLoading = false,
  errorMessage = "",
}) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(310, Math.max(218, width * 0.73));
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
          <View style={styles.kickerRow}>
            <View style={styles.kickerMark} />
            <Text style={styles.kicker}>Nursery Network</Text>
          </View>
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
            width={cardWidth}
            onPress={() => navigation.push("NurseryDirectory", { nurseryId: nursery.id })}
          />
        ))}

        <TouchableOpacity
          style={[styles.seeAllCard, { overflow: "hidden" }]}
          activeOpacity={0.84}
          onPress={() =>
            navigation.push("NurseryDirectory")
          }
        >
          <BotanicalArtwork />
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
    backgroundColor: "#fcfffb",
    marginHorizontal: 18,
    marginBottom: 12,
    borderRadius: 20,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: "#dceadc",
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
  kickerRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  kickerMark: { width: 4, height: 17, borderRadius: 2, backgroundColor: "#168443" },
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
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 16,
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#d8e8d9",
    elevation: 2,
    shadowColor: "#183c25",
    shadowOpacity: 0.09,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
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
    backgroundColor: "#e4f7e8",
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 9,
  },
  statusText: {
    color: "#166534",
    fontSize: 11,
    fontWeight: "800",
  },
  nurseryName: {
    color: "#111827",
    fontSize: 19,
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
    fontSize: 21,
    fontWeight: "800",
    marginTop: 10,
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    gap: 2,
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
