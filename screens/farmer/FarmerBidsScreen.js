import React from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import useBids, { useFarmerBidActions } from "../../hooks/useBids";

const money = (value) => `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

export default function FarmerBidsScreen({ navigation }) {
    const { bids, isLoading, errorMessage, refresh } = useBids("received");
    const { busyBidId, updateBid } = useFarmerBidActions(navigation, refresh);

    if (isLoading) {
        return (
            <View style={styles.centerState}>
                <ActivityIndicator
                    size="large"
                    color="#14532d"
                />
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
            refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} colors={["#14532d"]} />}
        >
            {errorMessage ? (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>Could not load bids</Text>
                    <Text style={styles.emptyText}>{errorMessage}</Text>
                    <TouchableOpacity onPress={refresh} style={styles.actions}>
                        <Text style={styles.emptyTitle}>Retry</Text>
                    </TouchableOpacity>
                </View>
            ) : bids.length === 0 ? (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>
                        No bids received
                    </Text>
                    <Text style={styles.emptyText}>
                        Contractor bids on active tree listings will
                        appear here.
                    </Text>
                </View>
            ) : (
                bids.map((bid) => (
                    <View style={styles.bidCard} key={bid.id}>
                        <Text style={styles.treeName}>
                            {bid.listingTitle}
                        </Text>
                        <Text style={styles.bidAmount}>
                            {money(bid.amount)}
                        </Text>
                        <Text style={styles.contractor}>
                            Contractor: {bid.contractorName}
                        </Text>
                        <Text
                            style={[
                                styles.status,
                                bid.status === "accepted" &&
                                    styles.statusApproved,
                                bid.status === "rejected" &&
                                    styles.statusRejected,
                            ]}
                        >
                            {bid.status}
                        </Text>

                        {bid.status === "pending" ? (
                            <View style={styles.actions}>
                                <TouchableOpacity
                                    style={styles.acceptButton}
                                    disabled={Boolean(busyBidId)}
                                    onPress={() =>
                                        updateBid(bid, "accepted")
                                    }
                                >
                                    <Text style={styles.buttonText}>
                                        Accept
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.rejectButton}
                                    disabled={Boolean(busyBidId)}
                                    onPress={() =>
                                        updateBid(bid, "rejected")
                                    }
                                >
                                    <Text style={styles.buttonText}>
                                        Reject
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        ) : null}
                        {busyBidId === bid.id ? <ActivityIndicator color="#14532d" /> : null}
                    </View>
                ))
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f5f5f5",
    },
    content: {
        padding: 20,
        paddingBottom: 50,
    },
    centerState: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#f5f5f5",
    },
    bidCard: {
        backgroundColor: "#fff",
        borderRadius: 18,
        padding: 20,
        marginBottom: 18,
        elevation: 2,
    },
    treeName: {
        fontSize: 20,
        fontWeight: "bold",
        color: "#111",
    },
    bidAmount: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#14532d",
        marginTop: 10,
    },
    contractor: {
        marginTop: 8,
        color: "#555",
    },
    status: {
        marginTop: 12,
        color: "#d97706",
        fontWeight: "bold",
        textTransform: "capitalize",
    },
    statusApproved: {
        color: "#15803d",
    },
    statusRejected: {
        color: "#dc2626",
    },
    actions: {
        flexDirection: "row",
        gap: 10,
        marginTop: 15,
    },
    acceptButton: {
        flex: 1,
        padding: 11,
        borderRadius: 10,
        alignItems: "center",
        backgroundColor: "#15803d",
    },
    rejectButton: {
        flex: 1,
        padding: 11,
        borderRadius: 10,
        alignItems: "center",
        backgroundColor: "#dc2626",
    },
    buttonText: {
        color: "#fff",
        fontWeight: "700",
    },
    emptyCard: {
        padding: 22,
        backgroundColor: "#fff",
        borderRadius: 16,
    },
    emptyTitle: {
        color: "#14532d",
        fontSize: 18,
        fontWeight: "bold",
    },
    emptyText: {
        color: "#555",
        lineHeight: 22,
        marginTop: 8,
    },
});
