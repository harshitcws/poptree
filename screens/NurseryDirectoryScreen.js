import BotanicalSurface from "../components/BotanicalSurface";
import React, {
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import ListingMedia from "../components/ListingMedia";
import LocationWithMap from "../components/LocationWithMap";
import useCurrentUserProfile from "../hooks/useCurrentUserProfile";

import {
  createNurseryOrder,
  subscribeToNurseryListings,
} from "../utils/firestoreData";
import {
  getFirebaseErrorMessage,
} from "../utils/firebaseAuth";

const money = (value) =>
  `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

function InfoChip({
  icon,
  label,
}) {
  return (
    <View style={styles.infoChip}>
      <Ionicons
        name={icon}
        size={14}
        color="#166534"
      />
      <Text
        style={styles.infoChipText}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

function NurseryListItem({ nursery, onPress }) {
  return (
    <TouchableOpacity
      style={styles.listItem}
      activeOpacity={0.82}
      accessibilityRole="button"
      accessibilityLabel={`Open ${nursery.nurseryName || "nursery"} listing`}
      onPress={onPress}
    >
      <View style={styles.listTop}>
        <View style={styles.logoCircle}>
          <Ionicons name="leaf-outline" size={22} color="#14532d" />
        </View>
        <View style={styles.listHeading}>
          <Text style={styles.nurseryName} numberOfLines={2}>{nursery.nurseryName || "Nursery"}</Text>
          <Text style={styles.listVariety} numberOfLines={2}>{[nursery.plantType, nursery.variety].filter(Boolean).join(" · ")}</Text>
        </View>
        <View style={styles.listChevron}>
          <Ionicons name="chevron-forward" size={18} color="#166534" />
        </View>
      </View>
      <View style={styles.listMetrics}>
        <Text style={styles.listPrice}>{money(nursery.price)} <Text style={styles.listUnit}>/ plant</Text></Text>
        <View style={styles.stockBadge}>
          <Ionicons name="cube-outline" size={14} color="#166534" />
          <Text style={styles.stockText}>{Number(nursery.quantity || 0).toLocaleString("en-IN")} plants</Text>
        </View>
      </View>
      {!!nursery.location && (
        <View style={styles.listLocation}>
          <Ionicons name="location-outline" size={16} color="#54745d" />
          <Text style={styles.listMeta} numberOfLines={2}>{nursery.location}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

function NurseryDirectoryCard({
  nursery,
  onBook,
}) {
  return (
    <View style={styles.card}>
      {nursery.mediaUrl || nursery.imageUrl ? (
        <ListingMedia
          item={nursery}
          nativeControls
          style={styles.cardImage}
        />
      ) : null}

      <View style={styles.cardHeader}>
        <View style={styles.logoCircle}>
          <Ionicons
            name="leaf-outline"
            size={22}
            color="#14532d"
          />
        </View>
        <View style={styles.cardTitleWrap}>
          <Text style={styles.nurseryName}>
            {nursery.nurseryName}
          </Text>
          <LocationWithMap
            location={nursery.location}
            latitude={nursery.latitude}
            longitude={nursery.longitude}
            textStyle={styles.locationText}
            rowStyle={styles.locationRow}
            numberOfLines={2}
          />
        </View>
      </View>

      <View style={styles.varietyRow}>
        <View style={styles.varietyWrap}>
          <Text style={styles.plantType}>
            {nursery.plantType}
          </Text>
          <Text style={styles.varietyText}>
            {nursery.variety}
          </Text>
        </View>
        <Text style={styles.rateText}>
          {money(nursery.price)}
        </Text>
      </View>

      <Text style={styles.description}>
        {nursery.description || "Fresh nursery stock available for booking."}
      </Text>

      <View style={styles.chipWrap}>
        <InfoChip
          icon="calendar-outline"
          label={
            "Booking: " +
            nursery.bookingStartDate +
            " - " +
            nursery.bookingEndDate
          }
        />
        <InfoChip
          icon="cube-outline"
          label={
            Number(nursery.quantity || 0).toLocaleString("en-IN") +
            " plants"
          }
        />
        <InfoChip
          icon="time-outline"
          label={nursery.age}
        />
        <InfoChip
          icon="car-outline"
          label={
            nursery.delivery
              ? "Delivery available"
              : "Pickup only"
          }
        />
        <InfoChip
          icon="call-outline"
          label={nursery.phoneNumber}
        />
      </View>

      <TouchableOpacity
        style={styles.bookButton}
        activeOpacity={0.84}
        onPress={() => onBook(nursery)}
      >
        <Ionicons
          name="bag-check-outline"
          size={18}
          color="#fff"
        />
        <Text style={styles.bookButtonText}>
          Book Plants
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export default function NurseryDirectoryScreen({ navigation, route }) {
  const nurseryId = route?.params?.nurseryId;
  const insets = useSafeAreaInsets();
  const { profile } = useCurrentUserProfile();
  const [nurseries, setNurseries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedNursery, setSelectedNursery] =
    useState(null);
  const [quantity, setQuantity] = useState("");
  const [isBooking, setIsBooking] = useState(false);

  useEffect(() => {
    return subscribeToNurseryListings(
      (items) => {
        setNurseries(items);
        setIsLoading(false);
      },
      (error) => {
        setIsLoading(false);
        Alert.alert(
          "Could not load nurseries",
          getFirebaseErrorMessage(error)
        );
      }
    );
  }, []);

  const closeBooking = () => {
    if (!isBooking) {
      setSelectedNursery(null);
      setQuantity("");
    }
  };

  const submitBooking = async () => {
    setIsBooking(true);

    try {
      const orderId = await createNurseryOrder(
        selectedNursery,
        quantity
      );
      closeBooking();
      setSelectedNursery(null);
      setQuantity("");
      Alert.alert(
        "Booking sent",
        `Booking ${orderId} is pending nursery confirmation.`,
        [
          { text: "Continue", style: "cancel" },
          {
            text: profile?.selectedRole === "Farmer" ? "View My Booking" : "View My Orders",
            onPress: () => navigation.navigate("Orders"),
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        "Could not create booking",
        getFirebaseErrorMessage(error)
      );
    } finally {
      setIsBooking(false);
    }
  };

  const visibleNurseries = nurseryId
    ? nurseries.filter((nursery) => nursery.id === nurseryId)
    : nurseries;

  return (
    <>
      <ScrollView
        style={styles.container}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 18,
          paddingBottom: 34 + insets.bottom,
        }}
      >
        {!nurseryId && (
          <BotanicalSurface style={styles.summaryCard}>
            <Text style={styles.summaryKicker}>PopTree Nursery Network</Text>
            <Text style={styles.summaryTitle}>{nurseries.length} listings available</Text>
          </BotanicalSurface>
        )}

        {isLoading ? (
          <ActivityIndicator
            size="large"
            color="#14532d"
            style={styles.loader}
          />
        ) : null}

        {!isLoading && nurseries.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              No nursery listings available
            </Text>
            <Text style={styles.emptyText}>
              New listings will appear here automatically.
            </Text>
          </View>
        ) : null}

        {!isLoading && nurseryId && visibleNurseries.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Listing unavailable</Text>
            <Text style={styles.emptyText}>This listing may have been removed.</Text>
          </View>
        ) : null}

        {visibleNurseries.map((nursery) => nurseryId ? (
          <NurseryDirectoryCard
            key={nursery.id}
            nursery={nursery}
            onBook={setSelectedNursery}
          />
        ) : (
          <NurseryListItem
            key={nursery.id}
            nursery={nursery}
            onPress={() => navigation.push("NurseryDirectory", { nurseryId: nursery.id })}
          />
        ))}
      </ScrollView>

      <Modal
        visible={Boolean(selectedNursery)}
        transparent
        animationType="fade"
        onRequestClose={closeBooking}
      >
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Book {selectedNursery?.variety}
            </Text>
            <Text style={styles.modalText}>
              Available:{" "}
              {Number(
                selectedNursery?.quantity || 0
              ).toLocaleString("en-IN")}{" "}
              plants at {money(selectedNursery?.price)} each
            </Text>
            <TextInput
              style={styles.quantityInput}
              placeholder="Enter quantity"
              keyboardType="number-pad"
              value={quantity}
              onChangeText={setQuantity}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                disabled={isBooking}
                onPress={closeBooking}
              >
                <Text style={styles.modalCancelText}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBookButton}
                disabled={isBooking}
                onPress={submitBooking}
              >
                {isBooking ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalBookText}>
                    Send Booking
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  listItem: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#d9e7db",
    elevation: 2,
    shadowColor: "#183c25",
    shadowOpacity: 0.08,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  listTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  listHeading: { flex: 1 },
  listVariety: { color: "#607285", fontSize: 14, marginTop: 3, fontWeight: "600" },
  listChevron: { width: 30, height: 30, borderRadius: 15, backgroundColor: "#eff8ee", alignItems: "center", justifyContent: "center" },
  listMetrics: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 16 },
  listPrice: { color: "#14532d", fontSize: 21, fontWeight: "800" },
  listUnit: { fontSize: 13, fontWeight: "600", color: "#607285" },
  stockBadge: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#e9f6e9", borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
  stockText: { color: "#166534", fontSize: 12, fontWeight: "700" },
  listLocation: { flexDirection: "row", alignItems: "flex-start", gap: 6, borderTopWidth: 1, borderTopColor: "#e8efe7", paddingTop: 10, marginTop: 12 },
  listMeta: { flex: 1, color: "#526477", fontSize: 13, lineHeight: 19 },
  summaryCard: {
    backgroundColor: "#14532d",
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
  },
  summaryKicker: {
    color: "#bbf7d0",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  summaryTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "900",
    marginTop: 8,
  },
  summaryText: {
    color: "#d1fae5",
    lineHeight: 20,
    marginTop: 9,
    fontWeight: "600",
  },
  loader: {
    marginTop: 30,
  },
  card: {
    backgroundColor: "#fcfffb",
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#d7e6d6",
  },
  cardImage: {
    width: "100%",
    height: 180,
    borderRadius: 13,
    marginBottom: 15,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoCircle: {
    width: 46,
    height: 46,
    borderRadius: 17,
    backgroundColor: "#dcfce7",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitleWrap: {
    flex: 1,
    marginLeft: 12,
  },
  nurseryName: {
    color: "#111827",
    fontSize: 18,
    fontWeight: "900",
  },
  locationText: {
    color: "#64748b",
    marginTop: 4,
    fontWeight: "600",
  },
  locationRow: { alignItems: "flex-start" },
  varietyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 16,
  },
  varietyWrap: {
    flex: 1,
    marginRight: 12,
  },
  plantType: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "700",
  },
  varietyText: {
    color: "#111827",
    fontSize: 16,
    fontWeight: "800",
    marginTop: 3,
  },
  rateText: {
    color: "#14532d",
    fontSize: 21,
    fontWeight: "900",
  },
  description: {
    color: "#475569",
    lineHeight: 20,
    marginTop: 10,
    fontWeight: "600",
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 14,
  },
  infoChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f4f8f2",
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginRight: 8,
    marginBottom: 8,
    maxWidth: "100%",
  },
  infoChipText: {
    color: "#334155",
    fontSize: 12,
    fontWeight: "700",
    marginLeft: 6,
    maxWidth: 255,
  },
  bookButton: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: "#14532d",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  bookButtonText: {
    color: "#fff",
    fontWeight: "800",
    marginLeft: 8,
  },
  emptyCard: {
    padding: 22,
    borderRadius: 16,
    backgroundColor: "#fcfffb",
  },
  emptyTitle: {
    color: "#14532d",
    fontSize: 18,
    fontWeight: "bold",
  },
  emptyText: {
    color: "#555",
    marginTop: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#fcfffb",
    borderRadius: 18,
    padding: 20,
  },
  modalTitle: {
    color: "#14532d",
    fontSize: 21,
    fontWeight: "900",
  },
  modalText: {
    color: "#555",
    lineHeight: 21,
    marginTop: 8,
  },
  quantityInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    padding: 14,
    marginTop: 18,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  modalCancelButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 11,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },
  modalCancelText: {
    color: "#334155",
    fontWeight: "800",
  },
  modalBookButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 11,
    backgroundColor: "#14532d",
    alignItems: "center",
    justifyContent: "center",
  },
  modalBookText: {
    color: "#fff",
    fontWeight: "800",
  },
});
