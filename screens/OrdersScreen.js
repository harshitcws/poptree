import BotanicalSurface from "../components/BotanicalSurface";
import {
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import useMyOrders from "../hooks/useMyOrders";
import LocationMapButton from "../components/LocationMapButton";
import {
  cancelNurseryBooking,
  deleteNurseryBooking,
  updateNurseryBooking,
  updateNurseryOrderStatus,
} from "../utils/firestoreData";
import { getFirebaseErrorMessage } from "../utils/firebaseAuth";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
];

const money = (value) =>
  `Rs ${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

function formatDate(value) {
  const date = typeof value?.toDate === "function"
    ? value.toDate()
    : value instanceof Date
      ? value
      : null;

  if (!date) {
    return "Not recorded";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusDetails(status) {
  switch (status) {
    case "confirmed":
      return {
        label: "Confirmed",
        backgroundColor: "#dcfce7",
        color: "#166534",
      };
    case "completed":
      return {
        label: "Completed",
        backgroundColor: "#dbeafe",
        color: "#1d4ed8",
      };
    case "cancelled":
      return {
        label: "Cancelled",
        backgroundColor: "#fee2e2",
        color: "#b91c1c",
      };
    default:
      return {
        label: "Pending",
        backgroundColor: "#fef3c7",
        color: "#b45309",
      };
  }
}

function DetailRow({ icon, label, value, mapLocation, latitude, longitude }) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  return (
    <View style={[styles.detailRow, mapLocation && styles.fullDetail]}>
      <Ionicons
        name={icon}
        size={17}
        color="#64748b"
      />
      <View style={styles.detailTextWrap}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
      {mapLocation ? <LocationMapButton location={mapLocation} latitude={latitude} longitude={longitude} size={19} buttonStyle={styles.mapButton} /> : null}
    </View>
  );
}

function PartyRow({ label, name, role, phone }) {
  return (
    <View style={styles.partyRow}>
      <Text style={styles.partyLabel}>{label}</Text>
      <View style={styles.partyDetails}>
        <Text style={styles.partyName} numberOfLines={2}>
          {name || "Not recorded"}
        </Text>
        <Text style={styles.partyMeta}>
          {[role, phone].filter(Boolean).join(" | ")}
        </Text>
      </View>
    </View>
  );
}

function ActionButton({
  busy,
  icon,
  label,
  onPress,
  tone = "primary",
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.82}
      disabled={busy}
      onPress={onPress}
      style={[
        styles.actionButton,
        tone === "danger" && styles.dangerButton,
        busy && styles.disabledButton,
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color="#fff" />
      ) : (
        <>
          <Ionicons name={icon} size={17} color="#fff" />
          <Text style={styles.actionButtonText}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

function OrderCard({
  busyOrderId,
  currentUserId,
  onChangeStatus,
  onDeleteBooking,
  onEditBooking,
  onCancelBooking,
  order,
}) {
  const status = statusDetails(order.status);
  const isNurseryBooking = order.orderType === "nursery_booking";
  const isSeller = order.sellerId === currentUserId;
  const canManage =
    isNurseryBooking &&
    isSeller &&
    ["pending", "confirmed"].includes(order.status);
  const isBuyer = isNurseryBooking && order.buyerId === currentUserId;
  const canEditBooking = isBuyer && order.status === "pending";
  const canCancelBooking = isBuyer && order.status === "confirmed";
  const isBusy = busyOrderId === order.id;
  const quantityUnit = isNurseryBooking ? "plants" : "trees";
  const hasQuantity =
    order.quantity !== null &&
    order.quantity !== undefined &&
    Number.isFinite(Number(order.quantity));
  const hasUnitPrice =
    order.unitPrice !== null &&
    order.unitPrice !== undefined &&
    Number.isFinite(Number(order.unitPrice));
  const quantity = hasQuantity
    ? `${Number(order.quantity).toLocaleString("en-IN")} ${quantityUnit}`
    : "Not recorded";
  const confirmation = order.status === "pending"
    ? "Awaiting seller confirmation"
    : status.label;

  return (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <View style={styles.orderIcon}>
          <Ionicons
            name={isNurseryBooking ? "leaf-outline" : "layers-outline"}
            size={22}
            color="#14532d"
          />
        </View>

        <View style={styles.orderHeading}>
          <Text style={styles.orderTitle} numberOfLines={2}>
            {order.productName || "Order"}
            {order.variety ? ` - ${order.variety}` : ""}
          </Text>
          <Text style={styles.orderType}>
            {isNurseryBooking ? "Nursery booking" : "Tree purchase"}
          </Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: status.backgroundColor },
          ]}
        >
          <Text style={[styles.statusText, { color: status.color }]}>
            {status.label}
          </Text>
        </View>
      </View>

      <View style={styles.orderIdRow}>
        <Text style={styles.orderIdLabel}>Order / Booking ID</Text>
        <Text style={styles.orderIdValue} numberOfLines={1} ellipsizeMode="middle" selectable>
          {order.id}
        </Text>
      </View>

      <View style={styles.partySection}>
        <PartyRow
          label="Buyer"
          name={order.buyerName}
          role={order.buyerRole}
          phone={order.buyerPhone}
        />
        <PartyRow
          label="Seller / Owner"
          name={order.sellerName}
          role={order.sellerRole}
          phone={order.sellerPhone}
        />
      </View>

      <View style={styles.detailsGrid}>
        <DetailRow
          icon="cube-outline"
          label="Quantity"
          value={quantity}
        />
        <DetailRow
          icon="pricetag-outline"
          label="Unit price"
          value={
            hasUnitPrice
              ? money(order.unitPrice)
              : "Not recorded"
          }
        />
        <DetailRow
          icon="calendar-outline"
          label="Order date"
          value={formatDate(order.createdAt)}
        />
        <DetailRow
          icon="checkmark-circle-outline"
          label="Confirmation"
          value={confirmation}
        />
        {order.bookingStartDate || order.bookingEndDate ? (
          <DetailRow
            icon="calendar-number-outline"
            label="Booking window"
            value={`${order.bookingStartDate || "Not recorded"} to ${order.bookingEndDate || "Not recorded"}`}
          />
        ) : null}
        <DetailRow
          icon="location-outline"
          label="Location"
          value={order.location}
          mapLocation={order.location}
          latitude={order.latitude}
          longitude={order.longitude}
        />
        {isNurseryBooking ? (
          <DetailRow
            icon="car-outline"
            label="Fulfilment"
            value={order.delivery ? "Delivery available" : "Pickup only"}
          />
        ) : null}
      </View>

      {order.description ? (
        <Text style={styles.description}>{order.description}</Text>
      ) : null}

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total amount</Text>
        <Text style={styles.totalAmount}>{money(order.totalAmount)}</Text>
      </View>

      {canManage ? (
        <View style={styles.actions}>
          {order.status === "pending" ? (
            <ActionButton
              busy={isBusy}
              icon="checkmark-outline"
              label="Confirm"
              onPress={() => onChangeStatus(order, "confirmed")}
            />
          ) : (
            <ActionButton
              busy={isBusy}
              icon="checkmark-done-outline"
              label="Complete"
              onPress={() => onChangeStatus(order, "completed")}
            />
          )}
          <ActionButton
            busy={isBusy}
            icon="close-outline"
            label="Cancel"
            onPress={() => onChangeStatus(order, "cancelled")}
            tone="danger"
          />
        </View>
      ) : null}

      {canEditBooking ? (
        <View style={styles.actions}>
          <ActionButton
            busy={isBusy}
            icon="create-outline"
            label="Edit booking"
            onPress={() => onEditBooking(order)}
          />
          <ActionButton
            busy={isBusy}
            icon="trash-outline"
            label="Delete"
            onPress={() => onDeleteBooking(order)}
            tone="danger"
          />
        </View>
      ) : null}

      {canCancelBooking ? (
        <View style={styles.actions}>
          <ActionButton
            busy={isBusy}
            icon="close-outline"
            label="Cancel booking"
            onPress={() => onCancelBooking(order)}
            tone="danger"
          />
        </View>
      ) : null}
    </View>
  );
}

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const {
    orders,
    currentUserId,
    isLoading,
    errorMessage,
    retry,
  } = useMyOrders();
  const [activeFilter, setActiveFilter] = useState("all");
  const [busyOrderId, setBusyOrderId] = useState("");
  const [editingOrder, setEditingOrder] = useState(null);
  const [editedQuantity, setEditedQuantity] = useState("");
  const pendingCount = orders.filter(
    (order) => order.status === "pending"
  ).length;
  const confirmedCount = orders.filter(
    (order) => ["confirmed", "completed"].includes(order.status)
  ).length;
  const visibleOrders = useMemo(() => {
    if (activeFilter === "pending") {
      return orders.filter((order) => order.status === "pending");
    }

    if (activeFilter === "confirmed") {
      return orders.filter((order) =>
        ["confirmed", "completed"].includes(order.status)
      );
    }

    return orders;
  }, [activeFilter, orders]);

  const changeStatus = async (order, status) => {
    setBusyOrderId(order.id);

    try {
      await updateNurseryOrderStatus(order, status);
    } catch (error) {
      Alert.alert(
        "Could not update order",
        getFirebaseErrorMessage(error)
      );
    } finally {
      setBusyOrderId("");
    }
  };

  const openBookingEditor = (order) => {
    setEditingOrder(order);
    setEditedQuantity(String(order.quantity ?? ""));
  };

  const saveBooking = async () => {
    if (!editingOrder) return;
    setBusyOrderId(editingOrder.id);

    try {
      await updateNurseryBooking(editingOrder, {
        quantity: editedQuantity,
      });
      setEditingOrder(null);
    } catch (error) {
      Alert.alert(
        "Could not edit booking",
        getFirebaseErrorMessage(error)
      );
    } finally {
      setBusyOrderId("");
    }
  };

  const confirmDeleteBooking = (order) => {
    Alert.alert(
      "Delete booking?",
      "This removes your pending booking from My Bookings.",
      [
        { text: "Keep booking", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setBusyOrderId(order.id);
            try {
              await deleteNurseryBooking(order);
            } catch (error) {
              Alert.alert(
                "Could not delete booking",
                getFirebaseErrorMessage(error)
              );
            } finally {
              setBusyOrderId("");
            }
          },
        },
      ]
    );
  };

  const confirmCancelBooking = (order) => {
    Alert.alert(
      "Cancel booking?",
      "The nursery will see that this confirmed booking was cancelled.",
      [
        { text: "Keep booking", style: "cancel" },
        {
          text: "Cancel booking",
          style: "destructive",
          onPress: async () => {
            setBusyOrderId(order.id);
            try {
              await cancelNurseryBooking(order);
            } catch (error) {
              Alert.alert(
                "Could not cancel booking",
                getFirebaseErrorMessage(error)
              );
            } finally {
              setBusyOrderId("");
            }
          },
        },
      ]
    );
  };

  const emptyTitle = activeFilter === "pending"
    ? "No pending orders"
    : activeFilter === "confirmed"
      ? "No confirmed orders"
      : "No orders or bookings";

  return (
    <View style={styles.container}>
      <FlatList
        data={visibleOrders}
        keyExtractor={(item) => item.recordKey}
        renderItem={({ item }) => (
          <OrderCard
            busyOrderId={busyOrderId}
            currentUserId={currentUserId}
            onChangeStatus={changeStatus}
            onDeleteBooking={confirmDeleteBooking}
            onEditBooking={openBookingEditor}
            onCancelBooking={confirmCancelBooking}
            order={item}
          />
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 32 + insets.bottom },
        ]}
        ListHeaderComponent={
          <>
            <BotanicalSurface style={styles.summaryCard}>
              <View style={styles.summaryMetric}>
                <Text style={styles.summaryNumber}>{orders.length}</Text>
                <Text style={styles.summaryLabel}>All orders</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryMetric}>
                <Text style={styles.summaryNumber}>{pendingCount}</Text>
                <Text style={styles.summaryLabel}>Pending</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryMetric}>
                <Text style={styles.summaryNumber}>{confirmedCount}</Text>
                <Text style={styles.summaryLabel}>Confirmed</Text>
              </View>
            </BotanicalSurface>

            <View style={styles.filters}>
              {FILTERS.map((filter) => (
                <TouchableOpacity
                  key={filter.key}
                  activeOpacity={0.8}
                  onPress={() => setActiveFilter(filter.key)}
                  style={[
                    styles.filterButton,
                    activeFilter === filter.key && styles.activeFilterButton,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      activeFilter === filter.key && styles.activeFilterText,
                    ]}
                  >
                    {filter.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {errorMessage ? (
              <View style={styles.errorCard}>
                <Ionicons name="warning-outline" size={22} color="#b91c1c" />
                <View style={styles.errorCopy}>
                  <Text style={styles.errorTitle}>Could not load all orders</Text>
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
                <TouchableOpacity onPress={retry} style={styles.retryButton}>
                  <Ionicons name="refresh-outline" size={19} color="#14532d" />
                </TouchableOpacity>
              </View>
            ) : null}
          </>
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator size="large" color="#14532d" />
              <Text style={styles.stateText}>Loading your orders...</Text>
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Ionicons name="receipt-outline" size={36} color="#166534" />
              <Text style={styles.emptyTitle}>{emptyTitle}</Text>
              <Text style={styles.emptyText}>
                Orders linked to your signed-in account will appear here automatically.
              </Text>
            </View>
          )
        }
      />

      <Modal
        visible={Boolean(editingOrder)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingOrder(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.editorCard}>
            <Text style={styles.editorTitle}>Edit booking</Text>
            <Text style={styles.editorSubtitle}>
              Change the number of plants. The total updates automatically.
            </Text>
            <Text style={styles.editorLabel}>Plant quantity</Text>
            <TextInput
              accessibilityLabel="Plant quantity"
              autoFocus
              keyboardType="number-pad"
              value={editedQuantity}
              onChangeText={(value) =>
                setEditedQuantity(value.replace(/[^0-9]/g, ""))
              }
              placeholder="Enter quantity"
              style={styles.editorInput}
              returnKeyType="done"
            />
            {editingOrder ? (
              <Text style={styles.editorTotal}>
                New total: {money(
                  (Number(editedQuantity) || 0) *
                    Number(editingOrder.unitPrice || 0)
                )}
              </Text>
            ) : null}
            <View style={styles.editorActions}>
              <TouchableOpacity
                style={[styles.editorButton, styles.editorCancelButton]}
                onPress={() => setEditingOrder(null)}
                disabled={busyOrderId === editingOrder?.id}
              >
                <Text style={styles.editorCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.editorButton, styles.editorSaveButton]}
                onPress={saveBooking}
                disabled={busyOrderId === editingOrder?.id}
              >
                {busyOrderId === editingOrder?.id ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.editorSaveText}>Save changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  summaryCard: {
    minHeight: 96,
    backgroundColor: "#164c36",
    borderRadius: 22,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  summaryMetric: {
    flex: 1,
    alignItems: "center",
  },
  summaryNumber: {
    color: "#fff",
    fontSize: 25,
    fontWeight: "900",
  },
  summaryLabel: {
    color: "#d1fae5",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 5,
    textAlign: "center",
  },
  summaryDivider: {
    width: 1,
    height: 44,
    backgroundColor: "#4d7c5f",
  },
  filters: {
    flexDirection: "row",
    backgroundColor: "#dfe8dc",
    borderRadius: 16,
    padding: 4,
    marginBottom: 14,
  },
  filterButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  activeFilterButton: {
    backgroundColor: "#ffffff",
  },
  filterText: {
    color: "#64748b",
    fontSize: 13,
    fontWeight: "800",
  },
  activeFilterText: {
    color: "#14532d",
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef2f2",
    borderColor: "#fecaca",
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  errorCopy: {
    flex: 1,
    marginHorizontal: 10,
  },
  errorTitle: {
    color: "#991b1b",
    fontWeight: "800",
  },
  errorText: {
    color: "#7f1d1d",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  retryButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  orderCard: {
    backgroundColor: "#ffffff",
    borderColor: "#d7e6d6",
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
  },
  orderHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  orderIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#dcfce7",
    alignItems: "center",
    justifyContent: "center",
  },
  orderHeading: {
    flex: 1,
    marginHorizontal: 11,
  },
  orderTitle: {
    color: "#111827",
    fontSize: 17,
    fontWeight: "900",
  },
  orderType: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  statusBadge: {
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "900",
  },
  orderIdRow: {
    borderTopColor: "#f1f5f9",
    borderTopWidth: 1,
    marginTop: 15,
    paddingTop: 13,
  },
  orderIdLabel: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  orderIdValue: {
    color: "#334155",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
    fontVariant: ["tabular-nums"],
  },
  partySection: {
    marginTop: 14,
  },
  partyRow: {
    flexDirection: "row",
    paddingVertical: 7,
  },
  partyLabel: {
    width: 96,
    color: "#64748b",
    fontSize: 12,
    fontWeight: "700",
  },
  partyDetails: {
    flex: 1,
  },
  partyName: {
    color: "#111827",
    fontSize: 14,
    fontWeight: "800",
  },
  partyMeta: {
    color: "#64748b",
    fontSize: 12,
    marginTop: 3,
  },
  detailsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderTopColor: "#f1f5f9",
    borderTopWidth: 1,
    marginTop: 8,
    paddingTop: 8,
  },
  detailRow: {
    width: "50%",
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 9,
    paddingRight: 6,
  },
  fullDetail: { width: "100%", paddingRight: 0, alignItems: "center" },
  detailTextWrap: {
    flex: 1,
    marginLeft: 9,
  },
  detailLabel: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: "700",
  },
  detailValue: {
    color: "#334155",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
    marginTop: 2,
  },
  mapButton: { width: 36, height: 36, borderRadius: 11 },
  description: {
    color: "#475569",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopColor: "#e2e8f0",
    borderTopWidth: 1,
    marginTop: 14,
    paddingTop: 14,
  },
  totalLabel: {
    color: "#475569",
    fontWeight: "800",
  },
  totalAmount: {
    color: "#14532d",
    fontSize: 20,
    fontWeight: "900",
  },
  actions: {
    flexDirection: "row",
    marginTop: 15,
    gap: 10,
  },
  actionButton: {
    flex: 1,
    minHeight: 46,
    backgroundColor: "#166534",
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  dangerButton: {
    backgroundColor: "#b91c1c",
  },
  disabledButton: {
    opacity: 0.62,
  },
  actionButtonText: {
    color: "#fff",
    fontWeight: "800",
    marginLeft: 6,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
  },
  editorCard: {
    backgroundColor: "#fcfffb",
    borderRadius: 20,
    padding: 22,
  },
  editorTitle: {
    color: "#14532d",
    fontSize: 22,
    fontWeight: "900",
  },
  editorSubtitle: {
    color: "#64748b",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 18,
  },
  editorLabel: {
    color: "#334155",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 8,
  },
  editorInput: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 54,
    fontSize: 18,
    color: "#111827",
  },
  editorTotal: {
    color: "#14532d",
    fontSize: 17,
    fontWeight: "900",
    marginTop: 14,
  },
  editorActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 22,
  },
  editorButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  editorCancelButton: {
    backgroundColor: "#f1f5f9",
  },
  editorSaveButton: {
    backgroundColor: "#14532d",
  },
  editorCancelText: {
    color: "#334155",
    fontSize: 15,
    fontWeight: "800",
  },
  editorSaveText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
  },
  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 54,
  },
  stateText: {
    color: "#64748b",
    fontWeight: "700",
    marginTop: 12,
  },
  emptyCard: {
    alignItems: "center",
    backgroundColor: "#fcfffb",
    borderColor: "#d7e6d6",
    borderWidth: 1,
    borderRadius: 16,
    padding: 28,
  },
  emptyTitle: {
    color: "#14532d",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 12,
  },
  emptyText: {
    color: "#64748b",
    lineHeight: 20,
    marginTop: 7,
    textAlign: "center",
  },
});
