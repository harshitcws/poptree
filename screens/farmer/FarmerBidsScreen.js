import BotanicalSurface from "../../components/BotanicalSurface";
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
            <BotanicalSurface style={styles.overview}>
                <View style={styles.overviewTop}>
                    <View style={styles.overviewTitle}>
                        <Text style={styles.overviewEyebrow}>BID OVERVIEW</Text>
                        <Text style={styles.overviewHeading}>Your offers</Text>
                    </View>
                    <View style={styles.overviewMark}><Text style={styles.overviewMarkText}>₹</Text></View>
                </View>
                <View style={styles.overviewStats}>
                    <View style={styles.stat}>
                        <Text style={styles.statValue}>{bids.length}</Text>
                        <Text style={styles.statLabel}>Total bids</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.stat}>
                        <Text style={styles.statValue}>{bids.filter((bid) => bid.status === "pending").length}</Text>
                        <Text style={styles.statLabel}>Awaiting response</Text>
                    </View>
                </View>
            </BotanicalSurface>
            {!errorMessage && bids.length > 0 && <Text style={styles.sectionHeading}>Received bids</Text>}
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
                        <View style={styles.cardHeader}>
                            <View style={styles.titleWrap}>
                                <Text style={styles.eyebrow}>TREE LISTING</Text>
                                <Text style={styles.treeName}>{bid.listingTitle || "Tree listing"}</Text>
                            </View>
                            <View style={[styles.statusPill, bid.status === "accepted" ? styles.approvedPill : bid.status === "rejected" ? styles.rejectedPill : styles.pendingPill]}>
                                <Text style={[styles.status, bid.status === "accepted" && styles.statusApproved, bid.status === "rejected" && styles.statusRejected]}>{bid.status}</Text>
                            </View>
                        </View>
                        <View style={styles.amountPanel}>
                            <Text style={styles.amountLabel}>Bid amount</Text>
                            <Text style={styles.bidAmount}>{money(bid.amount)}</Text>
                        </View>
                        <View style={styles.contractorRow}>
                            <View style={styles.avatar}>
                                <Text style={styles.avatarText}>{(bid.contractorName || "C").trim().charAt(0).toUpperCase()}</Text>
                            </View>
                            <View style={styles.titleWrap}>
                                <Text style={styles.amountLabel}>Contractor</Text>
                                <Text style={styles.contractor}>{bid.contractorName || "Contractor"}</Text>
                            </View>
                        </View>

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
                                    <Text style={[styles.buttonText, styles.rejectText]}>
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
        backgroundColor: "transparent",
    },
    content: {
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 50,
    },
    centerState: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "transparent",
    },
    overview: {
        backgroundColor: "#164c36",
        borderRadius: 22,
        padding: 18,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: "#276348",
    },
    overviewTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    overviewTitle: { flex: 1 },
    overviewEyebrow: { color: "#b5dfbd", fontSize: 11, fontWeight: "700", letterSpacing: 1.4 },
    overviewHeading: { color: "#ffffff", fontSize: 26, fontWeight: "800", marginTop: 3 },
    overviewMark: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#30684e", alignItems: "center", justifyContent: "center" },
    overviewMarkText: { color: "#d0efd4", fontSize: 23, fontWeight: "700" },
    overviewStats: { flexDirection: "row", alignItems: "center", backgroundColor: "#245b43", borderRadius: 14, padding: 12, marginTop: 15 },
    stat: { flex: 1, paddingHorizontal: 4 },
    statDivider: { width: 1, height: 34, backgroundColor: "#538267", marginHorizontal: 10 },
    statValue: { color: "#ffffff", fontSize: 20, fontWeight: "800" },
    statLabel: { color: "#c8e2ce", fontSize: 12, marginTop: 2, fontWeight: "600" },
    sectionHeading: { color: "#233b2c", fontSize: 19, fontWeight: "800", marginBottom: 10 },
    bidCard: {
        backgroundColor: "#ffffff",
        borderRadius: 18,
        padding: 15,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: "#d9e7db",
        elevation: 2,
        shadowColor: "#183c25",
        shadowOpacity: 0.08,
        shadowRadius: 5,
        shadowOffset: { width: 0, height: 2 },
    },
    cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
    titleWrap: { flex: 1 },
    eyebrow: { color: "#477052", fontSize: 11, fontWeight: "700", letterSpacing: 0.8 },
    treeName: { fontSize: 21, fontWeight: "800", color: "#17251c", marginTop: 3 },
    statusPill: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
    pendingPill: { backgroundColor: "#fff3d6" },
    approvedPill: { backgroundColor: "#e1f5e5" },
    rejectedPill: { backgroundColor: "#fee9e7" },
    status: { color: "#925400", fontWeight: "700", fontSize: 12, textTransform: "capitalize" },
    statusApproved: { color: "#166534" },
    statusRejected: { color: "#b42318" },
    amountPanel: { backgroundColor: "#f1f7ee", padding: 11, borderRadius: 12, marginTop: 12, borderLeftWidth: 3, borderLeftColor: "#64a56e" },
    amountLabel: { color: "#526859", fontSize: 12, fontWeight: "600" },
    bidAmount: { fontSize: 23, fontWeight: "800", color: "#14532d", marginTop: 2 },
    contractorRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 14 },
    avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#e4f2e5", alignItems: "center", justifyContent: "center" },
    avatarText: { color: "#166534", fontWeight: "800", fontSize: 16 },
    contractor: { color: "#26382c", fontSize: 15, fontWeight: "700", marginTop: 2 },
    actions: {
        flexDirection: "row",
        gap: 10,
        marginTop: 15,
    },
    acceptButton: {
        flex: 1,
        minHeight: 46,
        justifyContent: "center",
        borderRadius: 12,
        alignItems: "center",
        backgroundColor: "#15803d",
    },
    rejectButton: {
        flex: 1,
        minHeight: 46,
        justifyContent: "center",
        borderRadius: 12,
        alignItems: "center",
        backgroundColor: "#fff4f2",
        borderWidth: 1,
        borderColor: "#f4c7c1",
    },
    rejectText: { color: "#b42318" },
    buttonText: {
        color: "#fff",
        fontWeight: "700",
    },
    emptyCard: {
        padding: 22,
        backgroundColor: "#fcfffb",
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
